import { ServiceWorker } from "./ServiceWorker";

export default function CollectorLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ServiceWorker />
      {children}
    </>
  );
}
