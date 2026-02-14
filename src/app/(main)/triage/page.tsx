import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { TriageForm } from "./triage-form";

export default function TriagePage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>AI Triage</CardTitle>
        <CardDescription>
          Follow the steps below to get an AI-powered risk assessment. This is not a medical diagnosis.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <TriageForm />
      </CardContent>
    </Card>
  );
}
