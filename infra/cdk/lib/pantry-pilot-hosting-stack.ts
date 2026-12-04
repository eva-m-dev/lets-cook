import {
  CfnOutput,
  Duration,
  Fn,
  RemovalPolicy,
  Stack,
  type StackProps,
} from "aws-cdk-lib";
import * as apigatewayv2 from "aws-cdk-lib/aws-apigatewayv2";
import * as apigatewayv2integrations from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as apigatewayv2authorizers from "aws-cdk-lib/aws-apigatewayv2-authorizers";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as nodejs from "aws-cdk-lib/aws-lambda-nodejs";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import type { Construct } from "constructs";

interface PantryPilotHostingStackProps extends StackProps {
  siteAssetPath: string;
  apiHandlerEntryPath: string;
}

export class PantryPilotHostingStack extends Stack {
  constructor(
    scope: Construct,
    id: string,
    props: PantryPilotHostingStackProps,
  ) {
    super(scope, id, props);

    const siteDomainName = process.env.SITE_DOMAIN_NAME;
    const siteCertificateArn = process.env.SITE_CERTIFICATE_ARN;
    if (Boolean(siteDomainName) !== Boolean(siteCertificateArn)) {
      throw new Error(
        "Set both SITE_DOMAIN_NAME and SITE_CERTIFICATE_ARN, or leave both unset.",
      );
    }
    const certificate = siteCertificateArn
      ? acm.Certificate.fromCertificateArn(
          this,
          "SiteCertificate",
          siteCertificateArn,
        )
      : undefined;

    const siteBucket = new s3.Bucket(this, "SiteBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: true,
      removalPolicy: RemovalPolicy.RETAIN,
    });

    const userPool = new cognito.UserPool(this, "Users", {
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      removalPolicy: RemovalPolicy.RETAIN,
    });
    const domainPrefix = process.env.COGNITO_DOMAIN_PREFIX ?? `lets-cook-${this.account}`;
    userPool.addDomain("LoginDomain", {
      cognitoDomain: { domainPrefix },
    });
    const appUrl = process.env.AUTH_APP_URL ?? (
      siteDomainName ? `https://${siteDomainName}/` : "http://localhost:5173/"
    );
    const userPoolClient = userPool.addClient("WebClient", {
      generateSecret: false,
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.EMAIL],
        callbackUrls: [appUrl],
        logoutUrls: [appUrl],
      },
    });
    const savedRecipesTable = new dynamodb.Table(this, "SavedRecipes", {
      partitionKey: { name: "pk", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "sk", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      removalPolicy: RemovalPolicy.RETAIN,
    });

    const apiHandler = new nodejs.NodejsFunction(this, "ApiHandler", {
      entry: props.apiHandlerEntryPath,
      handler: "handler",
      runtime: lambda.Runtime.NODEJS_24_X,
      memorySize: 1024,
      timeout: Duration.seconds(25),
      reservedConcurrentExecutions: 5,
      environment: {
        BEDROCK_MODEL_ID: process.env.BEDROCK_MODEL_ID ?? "",
        SAVED_RECIPES_TABLE: savedRecipesTable.tableName,
      },
      bundling: {
        minify: true,
        sourceMap: true,
        bundleAwsSDK: true,
      },
    });
    savedRecipesTable.grantReadWriteData(apiHandler);

    const bedrockModelArn = process.env.BEDROCK_MODEL_ARN;
    if (bedrockModelArn) {
      apiHandler.addToRolePolicy(
        new iam.PolicyStatement({
          actions: ["bedrock:InvokeModel"],
          resources: [bedrockModelArn],
        }),
      );
    }

    const api = new apigatewayv2.HttpApi(this, "RecipeApi", {
      apiName: "PantryPilot API",
      createDefaultStage: false,
      corsPreflight: process.env.API_CORS_ALLOW_ORIGIN
        ? {
            allowOrigins: [process.env.API_CORS_ALLOW_ORIGIN],
            allowHeaders: ["content-type", "authorization"],
            allowMethods: [
              apigatewayv2.CorsHttpMethod.GET,
              apigatewayv2.CorsHttpMethod.POST,
              apigatewayv2.CorsHttpMethod.PUT,
              apigatewayv2.CorsHttpMethod.DELETE,
              apigatewayv2.CorsHttpMethod.OPTIONS,
            ],
            maxAge: Duration.hours(1),
          }
        : undefined,
    });
    const apiIntegration = new apigatewayv2integrations.HttpLambdaIntegration(
      "RecipeApiIntegration",
      apiHandler,
      { timeout: Duration.seconds(25) },
    );
    const issuer = `https://cognito-idp.${this.region}.${this.urlSuffix}/${userPool.userPoolId}`;
    const authorizer = new apigatewayv2authorizers.HttpJwtAuthorizer(
      "CognitoAuthorizer",
      issuer,
      { jwtAudience: [userPoolClient.userPoolClientId] },
    );
    const apiRoutes: Array<{
      path: string;
      methods: apigatewayv2.HttpMethod[];
    }> = [
      { path: "/api/health", methods: [apigatewayv2.HttpMethod.GET] },
      { path: "/api/ingredients", methods: [apigatewayv2.HttpMethod.GET] },
      {
        path: "/api/recipes/{recipeId}",
        methods: [apigatewayv2.HttpMethod.GET],
      },
      {
        path: "/api/recipes/search",
        methods: [apigatewayv2.HttpMethod.POST],
      },
      {
        path: "/api/ai/recipe-suggestions",
        methods: [apigatewayv2.HttpMethod.POST],
      },
      {
        path: "/api/ai/substitutions",
        methods: [apigatewayv2.HttpMethod.POST],
      },
      {
        path: "/api/ai/explanation",
        methods: [apigatewayv2.HttpMethod.POST],
      },
      { path: "/api/saved-recipes", methods: [apigatewayv2.HttpMethod.GET] },
      {
        path: "/api/saved-recipes/{recipeId}",
        methods: [apigatewayv2.HttpMethod.PUT, apigatewayv2.HttpMethod.DELETE],
      },
    ];
    for (const route of apiRoutes) {
      api.addRoutes({
        ...route,
        integration: apiIntegration,
        ...(route.path === "/api/health"
          ? {}
          : { authorizer, authorizationScopes: ["openid"] }),
      });
    }
    api.addStage("DefaultStage", {
      stageName: "$default",
      autoDeploy: true,
      throttle: { burstLimit: 10, rateLimit: 5 },
    });
    const apiDomainName = Fn.select(2, Fn.split("/", api.apiEndpoint));

    const distribution = new cloudfront.Distribution(this, "SiteDistribution", {
      defaultRootObject: "index.html",
      domainNames: siteDomainName ? [siteDomainName] : undefined,
      certificate,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(siteBucket),
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        compress: true,
      },
      additionalBehaviors: {
        "/api/*": {
          origin: new origins.HttpOrigin(apiDomainName, {
            protocolPolicy: cloudfront.OriginProtocolPolicy.HTTPS_ONLY,
          }),
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          viewerProtocolPolicy:
            cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          originRequestPolicy:
            cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          compress: true,
        },
      },
      ...(certificate
        ? {
            minimumProtocolVersion:
              cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
          }
        : {}),
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
    });

    new s3deploy.BucketDeployment(this, "DeployWebsite", {
      sources: [s3deploy.Source.asset(props.siteAssetPath)],
      destinationBucket: siteBucket,
      distribution,
      distributionPaths: ["/*"],
      prune: true,
      retainOnDelete: true,
      cacheControl: [
        s3deploy.CacheControl.maxAge(Duration.hours(1)),
        s3deploy.CacheControl.sMaxAge(Duration.days(1)),
      ],
    });

    new CfnOutput(this, "WebsiteUrl", {
      value: `https://${siteDomainName ?? distribution.distributionDomainName}`,
      description: "PantryPilot static site through CloudFront",
    });
    new CfnOutput(this, "SiteBucketName", {
      value: siteBucket.bucketName,
      description: "Private S3 bucket containing the built static site",
    });
    new CfnOutput(this, "CloudFrontDistributionId", {
      value: distribution.distributionId,
      description: "CloudFront distribution for cache invalidation",
    });
    new CfnOutput(this, "ApiEndpoint", {
      value: api.apiEndpoint,
      description:
        "API Gateway HTTP API endpoint (also proxied at /api by CloudFront)",
    });
    new CfnOutput(this, "CognitoAuthority", { value: issuer });
    new CfnOutput(this, "CognitoClientId", { value: userPoolClient.userPoolClientId });
    new CfnOutput(this, "CognitoDomain", {
      value: `https://${domainPrefix}.auth.${this.region}.amazoncognito.com`,
    });
    new CfnOutput(this, "AuthAppUrl", { value: appUrl });
    new CfnOutput(this, "SavedRecipesTableName", { value: savedRecipesTable.tableName });
  }
}
