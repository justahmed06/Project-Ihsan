import { Toaster } from "../../components/ui/toaster";
import { useToast } from "../../hooks/use-toast";
import { Row } from "../parts";

export function ToastDemo() {
  const { toast } = useToast();

  return (
    <div className="space-y-8 rounded-xl border bg-card p-6 text-card-foreground">
      <Row label="Trigger transient notifications">
        <button
          type="button"
          onClick={() =>
            toast({
              title: "Para 8 saved for Bilal",
              description: "Classified Weak · next portion assigned. Shared privately.",
            })
          }
          className="inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Show confirmation toast
        </button>

        <button
          type="button"
          onClick={() =>
            toast({
              variant: "destructive",
              title: "Could not save revision note",
              description: "Please check your connection and try saving again.",
            })
          }
          className="inline-flex min-h-10 items-center rounded-full border border-destructive/40 bg-destructive/10 px-5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/20"
        >
          Show destructive toast
        </button>
      </Row>
      <Toaster />
    </div>
  );
}
