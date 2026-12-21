import {Link} from "@tanstack/react-router";
import {RouterButtonLink} from "./RouterButtonLink";
import {Icon} from "@iconify/react";

const links = [
  {label: "الرئيسية", href: "/", icon: "akar-icons:home-alt1"},
  {label: "الحسابات", href: "/accounts", icon: "akar-icons:wallet"},
  {label: "المعاملات", href: "/transactions", icon: "akar-icons:home-alt1"},
  {label: "التقارير", href: "/reports", icon: "akar-icons:home-alt1"},
];

function Sidebar() {
  return (
    <aside className="w-64 h-full p-4 flex flex-col gap-6 rounded-(--radius)">
      <Link to="/" className="flex items-center gap-3 px-2 py-1">
        <img
          src="/logo.webp"
          alt="BuildLedger Logo"
          className="h-11 w-11 object-contain"
        />
        <span className="text-lg font-semibold tracking-tight text-foreground">
          BuildLedger
        </span>
      </Link>

      <ul className="space-y-2">
        {links.map((link, index) => (
          <li key={index}>
            <RouterButtonLink
              to={link.href}
              activeOptions={{exact: true}}
              variant="ghost"
              className="w-full justify-start transition-colors"
              activeProps={{
                variant: "secondary",
              }}>
              {link.icon && <Icon icon={link.icon} className="w-5 h-5 ml-2" />}
              {link.label}
            </RouterButtonLink>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export default Sidebar;
