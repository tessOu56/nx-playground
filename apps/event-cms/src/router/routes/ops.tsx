import { MarketAnalysisPage, OpsPage } from '../../features';
import { DashboardLayout } from '../../layouts';

export const opsRoutes = [
  {
    path: '/ops',
    element: <DashboardLayout />,
    children: [
      {
        index: true,
        element: <OpsPage />,
      },
      {
        path: 'market',
        element: <MarketAnalysisPage />,
      },
    ],
  },
];
