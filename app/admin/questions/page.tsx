import { redirect } from "next/navigation";

export default async function PreviousQuestions({searchParams}: {
  searchParams: Promise<{field?:string; rev?:string}>;
}) {
  const {field,rev} = await searchParams;
  const params = new URLSearchParams({tab:"question"});
  if (field) params.set("field",field);
  if (rev) params.set("rev",rev);
  redirect("/admin/fields?" + params);
}
