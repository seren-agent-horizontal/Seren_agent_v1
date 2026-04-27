// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
/**
 * Classifier Adapter Interface
 *
 * Abstracts the command-classification logic so the permission system
 * can use different classification backends (API-based classifier,
 * local heuristics, etc.).
 *
 * The classifier answers: "given this command/input, should it be
 * auto-allowed, auto-denied, or prompted to the user?"
 */

import type { PendingClassifierCheck } from '../../types/permissions.js'

/**
 * Result of a classifier evaluation.
 */
export interface ClassifierResult {
  matches: boolean
  matchedDescription?: string
  confidence: 'high' | 'medium' | 'low'
  reason: string
  /** Behavior recommended by the classifier */
  behavior: 'allow' | 'deny' | 'ask'
}

/**
 * Metadata about a pending async classifier check.
 * The actual classification runs in the background.
 */
export interface ClassifierCheckMetadata {
  command: string
  cwd: string
  descriptions: string[]
}

/**
 * Extended result for async classifier checks.
 */
export interface AsyncClassifierResult extends ClassifierResult {
  /** Set when the classifier check is running asynchronously */
  pendingCheck?: ClassifierCheckMetadata
  /** Auto-approved while waiting for user prompt */
  speculativeAllow?: boolean
}

/**
 * Core classifier adapter interface.
 * Implement this to plug in a different classification backend.
 */
export interface ClassifierAdapter {
  /**
   * Check if the classifier is enabled and available.
   * Returns false if the classifier should be skipped entirely.
   */
  isEnabled(): boolean

  /**
   * Classify a single command or input string.
   * Used for shell commands, file paths, and similar structured inputs.
   *
   * @param command - The command or input to classify
   * @param context - Additional context (cwd, user info, etc.)
   * @returns Classification result with recommended behavior
   */
  classify(
    command: string,
    context: ClassifierContext,
  ): Promise<ClassifierResult>

  /**
   * Classify multiple commands at once (e.g. for compound shell commands).
   * Returns a map of command -> result.
   */
  classifyBatch?(
    commands: string[],
    context: ClassifierContext,
  ): Promise<Map<string, ClassifierResult>>

  /**
   * Build the prompt descriptions used for the "allow" classification.
   * Returns an array of descriptions shown to the user when auto-allowing.
   */
  getAllowDescriptions(): string[]

  /**
   * Build the prompt descriptions used for the "deny" classification.
   */
  getDenyDescriptions(): string[]

  /**
   * Build the prompt descriptions used for the "ask" classification.
   */
  getAskDescriptions(): string[]

  /**
   * Called after a user allows a command that was not auto-approved.
   * Used to record examples for future classification improvements.
   */
  recordAllow?(command: string, context: ClassifierContext): void

  /**
   * Called after a user denies a command.
   */
  recordDeny?(command: string, context: ClassifierContext): void

  /**
   * Check if a tool/input should use the classifier.
   * Some tools may bypass the classifier entirely.
   */
  shouldClassify?(toolName: string): boolean
}

/**
 * Context passed to classifier methods.
 */
export interface ClassifierContext {
  cwd: string
  toolName: string
  input?: Record<string, unknown>
  /** Username for user-specific classification */
  userId?: string
  /** Session ID for session-specific classification */
  sessionId?: string
}

/**
 * Null classifier that always returns "ask" — used when no
 * real classifier is available or when classification is disabled.
 */
export const nullClassifierAdapter: ClassifierAdapter = {
  isEnabled: () => false,
  classify: async (_command, _context) => ({
    matches: false,
    confidence: 'low',
    reason: 'Classifier disabled',
    behavior: 'ask',
  }),
  getAllowDescriptions: () => [],
  getDenyDescriptions: () => [],
  getAskDescriptions: () => [],
}
