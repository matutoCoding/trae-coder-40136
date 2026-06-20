import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import Layout from '@/components/Layout';
import Notification from '@/components/Notification';
import DisplayPage from '@/pages/DisplayPage';
import TicketPage from '@/pages/TicketPage';
import ConsolePage from '@/pages/ConsolePage';
import MissedPage from '@/pages/MissedPage';
import LanePage from '@/pages/LanePage';
import SchedulePage from '@/pages/SchedulePage';
import SlotPage from '@/pages/SlotPage';
import CertificatePage from '@/pages/CertificatePage';
import StatsPage from '@/pages/StatsPage';

const router = createBrowserRouter([
  {
    path: '/',
    element: <DisplayPage />,
  },
  {
    element: <Layout />,
    children: [
      { path: '/ticket', element: <TicketPage /> },
      { path: '/console', element: <ConsolePage /> },
      { path: '/missed', element: <MissedPage /> },
      { path: '/lanes', element: <LanePage /> },
      { path: '/schedule', element: <SchedulePage /> },
      { path: '/slots', element: <SlotPage /> },
      { path: '/certificate', element: <CertificatePage /> },
      { path: '/stats', element: <StatsPage /> },
    ],
  },
]);

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Notification />
    </>
  );
}
