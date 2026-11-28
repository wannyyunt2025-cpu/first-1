import { Outlet, useMatch } from "react-router-dom"

import { FloatingHomeButton } from "@/components/layout/FloatingHomeButton"

export function AppShell() {
  const isProjectDetail = useMatch("/project/:id")

  return (
    <>
      <Outlet />
      {!isProjectDetail && <FloatingHomeButton />}
    </>
  )
}

