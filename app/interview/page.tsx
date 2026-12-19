import { readStandard } from "@/standard/library";
import { prepareInterview } from "@/standard/interview.mjs";
import InterviewForm from "./form";
import "./interview.css";

export const dynamic = "force-dynamic";
export const metadata = {title:"Lease interview | LeaseForms"};

export default async function InterviewPage() {
  const spec = prepareInterview(await readStandard("/interview"));
  return <InterviewForm spec={spec}/>;
}
