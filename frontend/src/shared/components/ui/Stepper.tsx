import React from "react";
import { clsx } from "clsx";

interface StepperProps {
  steps: string[];
  currentStep: number;
}

export function Stepper({ steps, currentStep }: StepperProps) {
  return (
    <div className="flex items-center">
      {steps.map((step, index) => {
        const isComplete = index < currentStep;
        const isCurrent = index === currentStep;
        return (
          <React.Fragment key={index}>
            <div className="flex items-center">
              <div
                className={clsx(
                  "flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium",
                  isComplete
                    ? "bg-teal text-on-accent"
                    : isCurrent
                    ? "bg-navy text-on-accent"
                    : "bg-surface text-muted"
                )}
              >
                {isComplete ? "✓" : index + 1}
              </div>
              <span
                className={clsx(
                  "ml-2 text-sm font-medium",
                  isCurrent ? "text-ink" : "text-muted"
                )}
              >
                {step}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div
                className={clsx(
                  "mx-4 h-0.5 flex-1",
                  isComplete ? "bg-teal" : "bg-slate-100"
                )}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}