export default function PageWrapper({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div style={{ padding: "28px 32px", maxWidth: 1400, margin: "0 auto", width: "100%" }} className={className}>
      {children}
    </div>
  );
}
