import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService); const router = inject(Router);
  try { return await auth.restore() || router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } }); }
  catch { return router.createUrlTree(['/login'], { queryParams: { connection: '1' } }); }
};
export const adminGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService); const router = inject(Router);
  try {
    if (!await auth.restore()) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    return auth.hasSystem('role_assignment') || router.createUrlTree(['/home'], { queryParams: { forbidden: '1' } });
  } catch { return router.createUrlTree(['/login'], { queryParams: { connection: '1' } }); }
};

export const businessGuard: CanActivateFn = async (route, state) => {
  const auth = inject(AuthService); const router = inject(Router);
  try {
    if (!await auth.restore()) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    const resource = route.data['resource'] as string;
    const action = (route.data['action'] as string | undefined) || 'read';
    return auth.has(resource, action) || router.createUrlTree(['/home'], { queryParams: { forbidden: '1' } });
  } catch { return router.createUrlTree(['/login'], { queryParams: { connection: '1' } }); }
};
