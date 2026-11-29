import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import type { IUser } from "@techtipshub/shared";

interface IUserProviderValues {
  user: IUser | null;
  isLoading: boolean;
  setUser: (user: IUser | null) => void;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
}

interface IProps {
  children: ReactNode;
  /**
   * The session `/_shell` resolved in `beforeLoad`. The provider seeds its
   * state with it and never asks the API again: by the time a screen renders,
   * the gate has already answered who is signed in.
   */
  initialUser: IUser | null;
}

const UserContext = createContext<IUserProviderValues | undefined>(undefined);

const UserProvider = ({ children, initialUser }: IProps) => {
  const [user, setUser] = useState<IUser | null>(initialUser);
  const [isLoading, setIsLoading] = useState(false);

  return (
    <UserContext.Provider value={{ user, setUser, isLoading, setIsLoading }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider context");
  }

  return context;
};

export default UserProvider;
