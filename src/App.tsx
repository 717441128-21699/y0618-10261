import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "@/components/Layout";
import FileManager from "@/pages/FileManager";
import ShareCenter from "@/pages/ShareCenter";
import Logs from "@/pages/Logs";
import ShareAccess from "@/pages/ShareAccess";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/s/:token" element={<ShareAccess />} />
        <Route element={<Layout />}>
          <Route path="/" element={<FileManager />} />
          <Route path="/shares" element={<ShareCenter />} />
          <Route path="/logs" element={<Logs />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
