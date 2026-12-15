import { OrganizerGuidePage } from '../../features/guide';
import { DashboardLayout } from '../../layouts';

export const guideRoutes = [
  {
    path: '/guide',
    element: <DashboardLayout />,
    children: [
      {
        index: true,
        element: <OrganizerGuidePage />,
      },
    ],
  },
];