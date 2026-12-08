import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../components/ui/tooltip";
import { Lock } from "lucide-react";
import { Row } from "../parts";

export function TooltipDemo() {
  return (
    <div className="space-y-8 rounded-xl border bg-card p-6 text-card-foreground">
      <TooltipProvider>
        <Row label="Hover or focus to reveal brief label">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
              >
                <Lock className="h-3.5 w-3.5 text-chart-2" aria-hidden />
                Private sitting
              </button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Visible only to you and your Qari</p>
            </TooltipContent>
          </Tooltip>
        </Row>
      </TooltipProvider>
    </div>
  );
}
