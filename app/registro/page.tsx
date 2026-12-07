import GuiaInstalacion from "@/components/ui/GuiaInstalacion";
import RegisterForm from "@/components/auth/RegisterForm";

export default function RegistroPage() {
  return (
    <main className="min-h-screen bg-black flex flex-col items-center justify-center px-4 py-8">
      <RegisterForm />
      <GuiaInstalacion />

    </main>
  );
}