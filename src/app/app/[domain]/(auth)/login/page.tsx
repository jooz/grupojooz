import { LoginForm } from "./login-form"

export default async function LoginPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  return <LoginForm domain={domain} />
}
