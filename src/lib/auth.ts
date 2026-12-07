export interface AuthUser {
  id: number;
  username: string;
  role: 'SUPERADMIN' | 'ADMIN';
  displayName: string;
}

export function parseJwt(token: string): AuthUser | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return {
      id: Number(
        payload[
          'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'
        ],
      ),
      username:
        payload[
          'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'
        ],
      role: payload[
        'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'
      ] as 'SUPERADMIN' | 'ADMIN',
      displayName: payload.displayName,
    };
  } catch {
    return null;
  }
}
