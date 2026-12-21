import { AuthForm } from '@/components/auth-form';

// Lee ?modo= directamente, sin <Suspense>: mismo patrón que /salon.
export const instant = false;

export default async function AccessPage({
  searchParams,
}: PageProps<'/acceso'>) {
  const { modo } = await searchParams;
  const tab = modo === 'registro' ? 'up' : 'in';
  // key: al cambiar ?modo= estando ya en /acceso, el formulario arranca de nuevo.
  return <AuthForm key={tab} initialTab={tab} />;
}
