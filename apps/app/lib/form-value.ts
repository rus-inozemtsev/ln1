/** The trimmed text of the form's field `name` ("" when it is missing). */
export function formValue(form: HTMLFormElement, name: string) {
  return String(new FormData(form).get(name) ?? "").trim();
}
