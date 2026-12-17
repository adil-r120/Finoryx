export function formatSecurityEventLabel(eventType: string): string {
  switch (eventType) {
    case 'LOGIN_SUCCESS':
      return 'Successful sign-in';
    case 'LOGIN_FAILED':
      return 'Failed sign-in';
    case 'ACCESS_DENIED':
      return 'Access denied';
    case 'PASSWORD_CHANGED':
      return 'Password changed';
    case 'ACCOUNT_DEACTIVATED':
      return 'Account deactivated';
    case 'ACCOUNT_ACTIVATED':
      return 'Account activated';
    case 'REGISTER':
      return 'Account registered';
    case 'LOGOUT':
      return 'Signed out';
    default:
      return eventType;
  }
}

export function getSecurityEventBadgeVariant(
  eventType: string,
  outcome: string
): 'success' | 'danger' | 'warning' | 'info' | 'neutral' {
  if (outcome === 'FAILURE' || outcome === 'DENIED') {
    return 'danger';
  }
  switch (eventType) {
    case 'LOGIN_SUCCESS':
    case 'ACCOUNT_ACTIVATED':
    case 'REGISTER':
      return 'success';
    case 'ACCOUNT_DEACTIVATED':
    case 'ACCESS_DENIED':
    case 'LOGIN_FAILED':
      return 'danger';
    case 'PASSWORD_CHANGED':
      return 'warning';
    case 'LOGOUT':
      return 'info';
    default:
      return 'neutral';
  }
}
