import { SesionProbadorProvider } from "@/components/look/SesionProbador";

/* El proveedor vive en el layout para que la fotografía de la clienta siga en
   memoria al pasar de un look a otro, sin volver a subirla. */
export default function ShopTheLookLayout({ children }: { children: React.ReactNode }) {
  return <SesionProbadorProvider>{children}</SesionProbadorProvider>;
}
