type AuthErrorLike = {
  message?: string;
  code?: string;
  status?: number;
} | null | undefined;

// Traduz os erros do Supabase Auth para mensagens claras em português.
export function translateAuthError(error: AuthErrorLike): string {
  if (!error) return 'Não foi possível concluir. Tente novamente.';

  const code = error.code ?? '';
  const message = (error.message ?? '').toLowerCase();

  if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }

  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.';
  }

  if (code === 'user_already_exists' || message.includes('already registered')) {
    return 'Este e-mail já está cadastrado.';
  }

  if (code === 'weak_password' || message.includes('password should be')) {
    return 'Senha muito fraca. Use pelo menos 8 caracteres.';
  }

  if (code === 'email_address_invalid' || message.includes('invalid email')) {
    return 'Informe um e-mail válido.';
  }

  if (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    error.status === 429 ||
    message.includes('rate limit')
  ) {
    return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  }

  if (code === 'signup_disabled') {
    return 'Novos cadastros estão desativados no momento.';
  }

  if (message.includes('network request failed') || message.includes('fetch failed')) {
    return 'Sem conexão com a internet. Verifique sua rede e tente de novo.';
  }

  return 'Não foi possível concluir. Tente novamente.';
}
