import UserShell from "../../components/user/user-shell.jsx";

export const metadata = {
  robots: { index: false, follow: false },
};

export default function UserLayout({ children }) {
  return <UserShell>{children}</UserShell>;
}
