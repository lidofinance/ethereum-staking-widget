import { createContext, useContext } from 'react';

export type FormStatus = {
  /** why the form cannot submit, whatever its values; none while it can */
  disabledReason?: string;
  /** a check the submit waits for is running: the submit is held and spins */
  isChecking?: boolean;
  hasWallet: boolean;
};

export const FormStatusContext = createContext<FormStatus>({
  hasWallet: false,
});
FormStatusContext.displayName = 'FormStatus';

/** the open form's status, for its shared parts (the submit) */
export const useFormStatus = () => useContext(FormStatusContext);
