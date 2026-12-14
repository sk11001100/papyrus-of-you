import { redirect } from 'next/navigation';
import { loginFromInput } from '@/lib/site';

/** `/u?login=…`: where the username form lands. Forwards to that scroll's own page. */
export default async function SummonPage({ searchParams }: { searchParams: Promise<{ login?: string | string[] }> }) {
  const { login } = await searchParams;
  const name = loginFromInput(Array.isArray(login) ? (login[0] ?? '') : (login ?? ''));
  redirect(name ? `/u/${encodeURIComponent(name)}` : '/');
}
