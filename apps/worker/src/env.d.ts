export interface Env {
  ENVIRONMENT: string;
  ADMIN_TOKEN?: string;

  DB: D1Database;
  AI: Ai;

  FEEDBACK_WORKFLOW: Workflow;

  VEC?: VectorizeIndex;
}