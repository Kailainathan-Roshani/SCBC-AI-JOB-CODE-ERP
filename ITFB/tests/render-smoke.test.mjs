import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

test('all ITFB routes and pages render cleanly without runtime or import errors', async () => {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });

  try {
    const [
      { AuthProvider },
      { ToastProvider },
      { default: DashboardPage },
      { default: ApplicationsPage },
      { default: ApplicationFormPage },
      { default: ApplicationDetailsPage },
      { default: AdminReviewPage },
      { default: ActivityPage },
      { default: NotFoundPage },
      { computeDashboardMetrics },
    ] = await Promise.all([
      vite.ssrLoadModule('/src/hooks/useAuth.jsx'),
      vite.ssrLoadModule('/src/hooks/useToast.jsx'),
      vite.ssrLoadModule('/src/pages/DashboardPage.jsx'),
      vite.ssrLoadModule('/src/pages/ApplicationsPage.jsx'),
      vite.ssrLoadModule('/src/pages/ApplicationFormPage.jsx'),
      vite.ssrLoadModule('/src/pages/ApplicationDetailsPage.jsx'),
      vite.ssrLoadModule('/src/pages/AdminReviewPage.jsx'),
      vite.ssrLoadModule('/src/pages/ActivityPage.jsx'),
      vite.ssrLoadModule('/src/pages/NotFoundPage.jsx'),
      vite.ssrLoadModule('/src/utils/normalize.js'),
    ]);

    const emptyMetrics = computeDashboardMetrics([]);

    const renderRoute = (initialPath) =>
      renderToString(
        React.createElement(
          AuthProvider,
          null,
          React.createElement(
            ToastProvider,
            null,
            React.createElement(
              MemoryRouter,
              { initialEntries: [initialPath] },
              React.createElement(
                Routes,
                null,
                React.createElement(Route, {
                  path: '/',
                  element: React.createElement(DashboardPage, {
                    applications: [],
                    metrics: emptyMetrics,
                    loading: false,
                    error: null,
                    isPermissionDenied: false,
                    activities: [],
                    activityLoading: false,
                  }),
                }),
                React.createElement(Route, {
                  path: '/applications',
                  element: React.createElement(ApplicationsPage, {
                    applications: [],
                    metrics: emptyMetrics,
                    loading: false,
                    error: null,
                    isPermissionDenied: false,
                  }),
                }),
                React.createElement(Route, {
                  path: '/applications/new',
                  element: React.createElement(ApplicationFormPage, {
                    metrics: emptyMetrics,
                  }),
                }),
                React.createElement(Route, {
                  path: '/applications/:id',
                  element: React.createElement(ApplicationDetailsPage, {
                    metrics: emptyMetrics,
                  }),
                }),
                React.createElement(Route, {
                  path: '/admin-review',
                  element: React.createElement(AdminReviewPage, {
                    applications: [],
                    metrics: emptyMetrics,
                    loading: false,
                    error: null,
                    isPermissionDenied: false,
                  }),
                }),
                React.createElement(Route, {
                  path: '/activity',
                  element: React.createElement(ActivityPage, {
                    metrics: emptyMetrics,
                    activities: [],
                    loading: false,
                    error: null,
                    isPermissionDenied: false,
                  }),
                }),
                React.createElement(Route, {
                  path: '*',
                  element: React.createElement(NotFoundPage, {
                    metrics: emptyMetrics,
                  }),
                })
              )
            )
          )
        )
      );

    const dashboardHtml = renderRoute('/');
    assert.match(dashboardHtml, /ITFB Module Dashboard/);
    assert.match(dashboardHtml, /Total Applications/);
    assert.match(dashboardHtml, /Draft Applications/);
    assert.match(dashboardHtml, /Pending Verification/);
    assert.match(dashboardHtml, /Correction Required/);
    assert.match(dashboardHtml, /Ready for RAMIS/);
    assert.match(dashboardHtml, /Submitted to RAMIS/);
    assert.match(dashboardHtml, /Completed/);
    assert.match(dashboardHtml, /ITFB Firebase Configuration Required/);

    const appsHtml = renderRoute('/applications');
    assert.match(appsHtml, /ITFB Applications Registry/);

    const formHtml = renderRoute('/applications/new');
    assert.match(formHtml, /New ITFB Application/);
    assert.match(formHtml, /Owner Full Name/);
    assert.match(formHtml, /Owner NIC Number/);

    const detailsHtml = renderRoute('/applications/sample_id');
    assert.match(detailsHtml, /Application Details/);

    const adminHtml = renderRoute('/admin-review');
    assert.match(adminHtml, /Admin Review &amp; RAMIS Processing/);

    const activityHtml = renderRoute('/activity');
    assert.match(activityHtml, /ITFB Activity &amp; Audit Log/);

    const notFoundHtml = renderRoute('/does-not-exist');
    assert.match(notFoundHtml, /404 — Route Not Found/);
  } finally {
    await vite.close();
  }
});
