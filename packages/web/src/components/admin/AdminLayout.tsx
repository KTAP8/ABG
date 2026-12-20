import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ExternalLink, Layers, ListOrdered, Shirt } from 'lucide-react'
import th from '../../locales/th.json'
import { useCatalog } from './CatalogProvider'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/components/admin/ui/sidebar'
import { Button } from '@/components/admin/ui/button'
import { Toaster } from '@/components/admin/ui/sonner'

const LANGUAGE_KEY = 'abg_admin_lang'

/** The storefront only ships English; the admin adds Thai and switches back on the way out. */
function useAdminLanguage() {
  const { i18n } = useTranslation()

  useEffect(() => {
    i18n.addResourceBundle('th', 'translation', th, true, true)
    void i18n.changeLanguage(localStorage.getItem(LANGUAGE_KEY) === 'th' ? 'th' : 'en')
    return () => {
      void i18n.changeLanguage('en')
    }
  }, [i18n])

  return {
    language: i18n.language,
    toggle: () => {
      const next = i18n.language === 'th' ? 'en' : 'th'
      localStorage.setItem(LANGUAGE_KEY, next)
      void i18n.changeLanguage(next)
    },
  }
}

function Nav() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { setOpenMobile } = useSidebar()
  const { productDrafts, dropDrafts, shopDraft } = useCatalog()
  const links = [
    { to: '/admin/products', label: t('admin.products'), icon: Shirt, unsaved: Object.keys(productDrafts).length > 0 },
    { to: '/admin/drops', label: t('admin.drops'), icon: Layers, unsaved: Object.keys(dropDrafts).length > 0 },
    { to: '/admin/shop-order', label: t('admin.shop.title'), icon: ListOrdered, unsaved: shopDraft !== null },
  ]

  return (
    <SidebarMenu>
      {links.map(({ to, label, icon: Icon, unsaved }) => (
        <SidebarMenuItem key={to}>
          <SidebarMenuButton asChild isActive={pathname.startsWith(to)}>
            <Link to={to} onClick={() => setOpenMobile(false)}>
              <Icon />
              <span>{label}</span>
              {unsaved && (
                <span className="ml-auto size-2 rounded-full bg-primary" title={t('admin.unsaved')} />
              )}
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  )
}

export function AdminLayout() {
  const { t } = useTranslation()
  const { language, toggle } = useAdminLanguage()

  useEffect(() => {
    document.body.classList.add('admin')
    return () => document.body.classList.remove('admin')
  }, [])

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="px-4 py-3 text-sm font-semibold">{t('admin.title')}</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <Nav />
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <Button variant="ghost" className="justify-start" onClick={toggle}>
            {language === 'th' ? 'English' : 'ไทย'}
          </Button>
          {/* A new tab, so unsaved edits stay here. */}
          <Button variant="ghost" className="justify-start" asChild>
            <a href="/" target="_blank" rel="noreferrer">
              <ExternalLink />
              {t('admin.view_store')}
            </a>
          </Button>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="min-w-0">
        <header className="flex h-12 items-center border-b px-4 md:hidden">
          <SidebarTrigger />
        </header>
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-6 md:px-8">
          <Outlet />
        </div>
      </SidebarInset>
      <Toaster position="top-center" />
    </SidebarProvider>
  )
}
