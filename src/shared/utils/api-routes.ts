import { Router } from 'express';

export interface ApiRoute {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  description: string;
}

export const getAllRoutes = (router: Router, basePath: string = ''): ApiRoute[] => {
  const routes: ApiRoute[] = [];

  router.stack.forEach((middleware: any) => {
    if (middleware.route) {
      const methods = Object.keys(middleware.route.methods);
      methods.forEach((method: string) => {
        routes.push({
          method: method.toUpperCase() as ApiRoute['method'],
          path: basePath + middleware.route.path,
          description: `${method.toUpperCase()} ${basePath}${middleware.route.path}`,
        });
      });
    } else if (middleware.name === 'router') {
      // Handle nested routers
      const nestedPath = basePath + (middleware.regexp.source.replace('\\/?', '').replace('(?=\\/|$)', '') || '');
      const nestedRoutes = getAllRoutes(middleware.handle as Router, nestedPath);
      routes.push(...nestedRoutes);
    }
  });

  return routes;
};

