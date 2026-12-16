import { IDV_URL, idvMessage, isIdvVerified, type IdvCheck } from "@/lib/auth/idv";
import { idvLabels } from "@/lib/idv-label";
import type { CheckItem } from "./Checklist";

export function idvChecklistItem({ status, fresh }: IdvCheck): CheckItem {
  const ok = isIdvVerified(status);
  return {
    label: "ID verified with Hack Club",
    ok,
    value: fresh || ok ? idvLabels[status ?? "needs_submission"] : "couldn't check",
  };
}

export function IdvHint({ status, fresh }: IdvCheck) {
  if (isIdvVerified(status)) return null;
  let hint;
  if (status === "pending") {
    hint = "Your verification is in review. Check back once it's approved.";
  } else if (!status || status === "needs_submission") {
    hint = (
      <>
        <a href={IDV_URL} target="_blank" rel="noreferrer" className="text-hc-blue-dark underline underline-offset-2 hover:text-hc-dark">
          Verify your ID
        </a>{" "}
        on Hack Club Auth, then come back here.
      </>
    );
  } else {
    hint = idvMessage(status, fresh);
  }
  return <p className="mt-3 text-sm text-hc-dark/70">{hint}</p>;
}
