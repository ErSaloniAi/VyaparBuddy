// Re-export for backwards compatibility.
// Older code imports: "../dashboardpage/context/ToastContext" from components/.
// The actual implementation lives at: src/components/dashboardpage/context/ToastContext.jsx
export * from "../../components/dashboardpage/context/ToastContext.jsx";
export { ToastProvider as default } from "../../components/dashboardpage/context/ToastContext.jsx";

