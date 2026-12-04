import { Sparkles } from "lucide-react";
import type { RecipeSearchActivity } from "../../types/workflow";

interface AiActivityPanelProps {
  activity: RecipeSearchActivity;
}

export function AiActivityPanel({ activity }: AiActivityPanelProps) {
  return (
    <details className="workflow-panel">
      <summary className="workflow-summary">
        <span className="workflow-summary-title">
          <Sparkles size={15} />
          {activity.simulated ? "Simulated AI activity" : "AI activity"}
        </span>
        <span className="workflow-summary-meta">
          {activity.providerName} · RAG {activity.ragStatus.toLowerCase()}
        </span>
      </summary>
      <div className="workflow-body">
        <p className="workflow-disclaimer">
          {activity.mcpProtocol === "simulated"
            ? "Demo execution only. Retrieval uses local ingredient overlap; AI output and tool calls are simulated."
            : activity.ragStatus === "Not used"
              ? "Ollama generated this recipe locally from your ingredients and preferences. No recipe retrieval or MCP tools were used."
              : "Lambda retrieved recipes using exact ingredient overlap and called Amazon Bedrock directly. No MCP tools were used."}
        </p>
        <dl className="workflow-metrics">
          <div className="workflow-metric">
            <dt>AI provider</dt>
            <dd>{activity.providerName}</dd>
          </div>
          <div className="workflow-metric">
            <dt>RAG status</dt>
            <dd>{activity.ragStatus}</dd>
          </div>
          <div className="workflow-metric">
            <dt>Recipes retrieved</dt>
            <dd>{activity.retrievedCount}</dd>
          </div>
          <div className="workflow-metric">
            <dt>MCP tools invoked</dt>
            <dd>{activity.toolExecutions.length}</dd>
          </div>
          <div className="workflow-metric">
            <dt>Approval</dt>
            <dd>{activity.approvalStatus}</dd>
          </div>
        </dl>

        <h3 className="workflow-heading">Execution steps</h3>
        <ol className="workflow-steps">
          {activity.steps.map((step, index) => (
            <li className={`workflow-step ${step.status}`} key={step.id}>
              <span className="workflow-step-number" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <strong>{step.title}</strong>
                <p>{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>

        {activity.toolExecutions.length > 0 && (
          <>
            <h3 className="workflow-heading">Simulated MCP tool executions</h3>
            <div className="tool-execution-grid">
              {activity.toolExecutions.map((tool) => (
                <article className="tool-execution" key={tool.name}>
                  <h4>{tool.name}</h4>
                  <p>{tool.description}</p>
                  <p>
                    <strong>Input:</strong> {tool.inputSummary}
                  </p>
                  <p>
                    <strong>Output:</strong> {tool.outputSummary}
                  </p>
                </article>
              ))}
            </div>
          </>
        )}

        <details className="workflow-prompt">
          <summary>Prompt context passed to {activity.providerName}</summary>
          <pre>{activity.promptContext}</pre>
        </details>
      </div>
    </details>
  );
}
