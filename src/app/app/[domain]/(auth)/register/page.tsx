import { RegisterForm } from "./register-form"

export default async function RegisterPage({
  params,
}: {
  params: Promise<{ domain: string }>
}) {
  const { domain } = await params
  return <RegisterForm domain={domain} />
}
