import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, PAGE_ROUTES } from "@/core/constants/page-routes";

export default function RootPage(): never {
  redirect(PAGE_ROUTES.detector(DEFAULT_LOCALE));
}
