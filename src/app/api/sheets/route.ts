import { NextRequest, NextResponse } from 'next/server';
import { classifyAppsScriptText, isValidScriptUrl } from '@/lib/sheets';

export const dynamic = 'force-dynamic';

const UPSTREAM_TIMEOUT_MS = 15000;

type SheetAction = 'ping' | 'pull' | 'push';

async function forwardToAppsScript(params: {
  url: string;
  action: SheetAction;
  token?: string;
  data?: unknown;
}) {
  const cleanUrl = String(params.url || '').trim();
  if (!isValidScriptUrl(cleanUrl)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'URL inválida. Debe iniciar con https://script.google.com/macros/s/... y terminar en /exec',
      },
      { status: 400 }
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    let upstreamResponse: Response;

    if (params.action === 'push') {
      upstreamResponse = await fetch(cleanUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'push',
          token: params.token || '',
          data: params.data,
        }),
        redirect: 'follow',
        cache: 'no-store',
        signal: controller.signal,
      });
    } else {
      const target = new URL(cleanUrl);
      target.searchParams.set('action', params.action);
      if (params.token) target.searchParams.set('token', params.token);
      target.searchParams.set('_t', String(Date.now()));

      upstreamResponse = await fetch(target.toString(), {
        method: 'GET',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        redirect: 'follow',
        cache: 'no-store',
        signal: controller.signal,
      });
    }

    const rawText = await upstreamResponse.text();
    const classified = classifyAppsScriptText(rawText, upstreamResponse.status);
    return NextResponse.json(classified.body, { status: classified.status });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return NextResponse.json(
        { ok: false, error: 'Tiempo de espera agotado al conectar con Google Apps Script.' },
        { status: 504 }
      );
    }
    const msg = err instanceof Error ? err.message : 'Error de red al consultar Google Apps Script.';
    return NextResponse.json({ ok: false, error: msg }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url') || '';
  const rawAction = req.nextUrl.searchParams.get('action') || 'ping';
  const action: SheetAction = rawAction === 'pull' ? 'pull' : 'ping';
  const token = req.nextUrl.searchParams.get('token') || '';

  return forwardToAppsScript({ url, action, token });
}

export async function POST(req: NextRequest) {
  let body: { url?: string; token?: string; action?: string; data?: unknown };
  try {
    body = (await req.json()) as {
      url?: string;
      token?: string;
      action?: string;
      data?: unknown;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Cuerpo JSON inválido en /api/sheets.' },
      { status: 400 }
    );
  }

  const rawAction = body.action || 'ping';
  const action: SheetAction =
    rawAction === 'push' ? 'push' : rawAction === 'pull' ? 'pull' : 'ping';

  return forwardToAppsScript({
    url: body.url || '',
    action,
    token: body.token || '',
    data: body.data,
  });
}
