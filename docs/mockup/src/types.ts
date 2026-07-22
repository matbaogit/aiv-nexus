/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AIVDocument {
  id: string;
  title: string;
  content: string;
  date: string;
  author: string;
  team: string;
  type: 'weekly_update' | 'meeting_note' | 'discussion';
  processedAt?: string;
}

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'overdue';

export interface AIVTask {
  id: string;
  documentId: string;
  title: string;
  owner: string; // Person or Team responsible
  team: string; // The parent team
  deadline: string; // YYYY-MM-DD
  status: TaskStatus;
  progress: number; // 0-100
  sourceQuote: string; // Original text snippet
}

export interface AIVBlocker {
  id: string;
  documentId: string;
  taskName: string; // Associated task or deliverable
  description: string;
  owner: string; // Who is blocked / Who needs to act
  team: string; // Team affected
  status: 'active' | 'resolved';
  sourceQuote: string;
}

export interface AIVDecision {
  id: string;
  documentId: string;
  title: string;
  context: string; // Why and how
  team: string; // Team that decided
  date: string;
  sourceQuote: string;
}

export interface AIVDependency {
  id: string;
  documentId: string;
  task: string; // The task that is waiting
  blockedBy: string; // The task or resource it is waiting on
  owner: string; // Owner of the blocker item
  team: string; // Team responsible for the dependency blocker
  sourceQuote: string;
}

export type RiskType = 'stale_task' | 'high_impact_dependency' | 'repeated_blocker' | 'overdue_task';

export interface AIVRisk {
  id: string;
  type: RiskType;
  title: string;
  description: string;
  impact: string;
  proposedAction: string;
  status: 'active' | 'addressed';
  team: string;
  relatedIds: {
    tasks?: string[];
    blockers?: string[];
    dependencies?: string[];
  };
}

export interface AIVPerson {
  id: string;
  name: string;
  team: string;
  auto_created: boolean;
  mention_source_ids: string[];
}

export interface AIVTeam {
  id: string;
  name: string;
  auto_created: boolean;
  mention_source_ids: string[];
}

export interface AIVAuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: 'create' | 'update' | 'delete' | 'auto_commit' | 'risk_detected';
  entityType: 'document' | 'task' | 'blocker' | 'decision' | 'dependency' | 'person' | 'team';
  entityId: string;
  details: string;
}

export interface AIVDataState {
  documents: AIVDocument[];
  tasks: AIVTask[];
  blockers: AIVBlocker[];
  decisions: AIVDecision[];
  dependencies: AIVDependency[];
  risks: AIVRisk[];
  persons?: AIVPerson[];
  teams?: AIVTeam[];
  auditLogs?: AIVAuditLog[];
}

export interface ExtractionResult {
  tasks: Omit<AIVTask, 'id' | 'documentId'>[];
  blockers: Omit<AIVBlocker, 'id' | 'documentId'>[];
  decisions: Omit<AIVDecision, 'id' | 'documentId'>[];
  dependencies: Omit<AIVDependency, 'id' | 'documentId'>[];
}
