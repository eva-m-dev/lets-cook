import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import type { Recipe } from "../../../src/types/recipe";

export interface SavedRecipeRepository {
  list(userId: string): Promise<Recipe[]>;
  save(userId: string, recipe: Recipe): Promise<void>;
  remove(userId: string, recipeId: string): Promise<void>;
}

export class DynamoSavedRecipeRepository implements SavedRecipeRepository {
  constructor(
    private readonly tableName: string,
    private readonly client = DynamoDBDocumentClient.from(new DynamoDBClient({})),
  ) {
    if (!tableName.trim()) throw new Error("SAVED_RECIPES_TABLE must be configured.");
  }

  async list(userId: string): Promise<Recipe[]> {
    const recipes: Recipe[] = [];
    let cursor: Record<string, unknown> | undefined;
    do {
      const result = await this.client.send(new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: "pk = :pk AND begins_with(sk, :prefix)",
        ExpressionAttributeValues: { ":pk": `USER#${userId}`, ":prefix": "RECIPE#" },
        ExclusiveStartKey: cursor,
      }));
      for (const item of result.Items ?? []) {
        recipes.push(item.recipe as Recipe);
      }
      cursor = result.LastEvaluatedKey;
    } while (cursor);
    return recipes;
  }

  async save(userId: string, recipe: Recipe): Promise<void> {
    await this.client.send(new PutCommand({
      TableName: this.tableName,
      Item: { pk: `USER#${userId}`, sk: `RECIPE#${recipe.id}`, recipe },
    }));
  }

  async remove(userId: string, recipeId: string): Promise<void> {
    await this.client.send(new DeleteCommand({
      TableName: this.tableName,
      Key: { pk: `USER#${userId}`, sk: `RECIPE#${recipeId}` },
    }));
  }
}
