import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Layout from "@/components/Layout";
import Inventory from "@/pages/Inventory";
import Inbound from "@/pages/Inbound";
import Outbound from "@/pages/Outbound";
import Alert from "@/pages/Alert";
import Stocktake from "@/pages/Stocktake";
import Reports from "@/pages/Reports";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/inventory" replace />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="inbound" element={<Inbound />} />
          <Route path="outbound" element={<Outbound />} />
          <Route path="alert" element={<Alert />} />
          <Route path="stocktake" element={<Stocktake />} />
          <Route path="reports" element={<Reports />} />
          <Route path="*" element={<Navigate to="/inventory" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}
