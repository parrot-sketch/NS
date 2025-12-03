/**
 * Data Display Component Types
 * Type definitions for data display components (EmptyState, LifecycleFlowchart, etc.)
 */

import type { ComponentType, ReactNode } from "react";

type IconRenderable = ReactNode | ComponentType<{ className?: string }>;

/**
 * Lifecycle step in a process flow
 */
export interface LifecycleStep {
  id: string;
  label: string;
  icon?: IconRenderable;
  color?: string;
  description?: string;
}

/**
 * Connection between lifecycle steps
 */
export interface LifecycleConnection {
  from: string;
  to: string;
  label?: string;
  type?: "solid" | "dashed";
  condition?: string; // Optional condition label
}

/**
 * Lifecycle flowchart configuration
 */
export interface LifecycleFlowchartProps {
  steps: LifecycleStep[];
  connections: LifecycleConnection[];
  currentStep?: string;
  orientation?: "horizontal" | "vertical";
  title?: string;
  className?: string;
}

/**
 * Empty state action button
 */
export interface EmptyStateAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary" | "outline";
  icon?: IconRenderable;
  disabled?: boolean;
  permission?: string;
}

/**
 * Empty state feature list item
 */
export interface EmptyStateFeature {
  label: string;
  icon?: IconRenderable;
  completed?: boolean;
  description?: string;
}

/**
 * EmptyState component props
 */
export interface EmptyStateProps {
  /**
   * Main icon or illustration
   */
  icon?: IconRenderable;
  
  /**
   * Main title
   */
  title: string;
  
  /**
   * Description text
   */
  description?: string;
  
  /**
   * Primary action button
   */
  primaryAction?: EmptyStateAction;
  
  /**
   * Secondary action (usually import or link)
   */
  secondaryAction?: EmptyStateAction;
  
  /**
   * Lifecycle flowchart to display
   */
  lifecycleDiagram?: LifecycleFlowchartProps;
  
  /**
   * List of features/capabilities
   */
  features?: EmptyStateFeature[];
  
  /**
   * Additional help text or links
   */
  helpText?: string | ReactNode;
  
  /**
   * Custom className
   */
  className?: string;
  
  /**
   * Size variant
   */
  size?: "default" | "compact" | "large";
}

