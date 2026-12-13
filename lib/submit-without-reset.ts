import { type FormEvent, startTransition } from "react";

/**
 * React resets a <form action={…}> after every submit, which wipes what
 * people typed when the server sends back a validation error. Calling the
 * action ourselves keeps the fields; `action` stays on the form so it still
 * works before JavaScript loads.
 */
export function submitWithoutReset(dispatch: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => dispatch(formData));
  };
}
