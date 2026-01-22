import { Head } from "$fresh/runtime.ts";
import LoginForm from "../islands/LoginForm.tsx";

export default function Login() {
  return (
    <>
      <Head>
        <title>Login - iamhere</title>
      </Head>
      <div class="login-container">
        <LoginForm />
      </div>
    </>
  );
}
