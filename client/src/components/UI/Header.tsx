import { Dropdown, Layout, MenuProps, Button, Avatar } from 'antd';
import { useRouter } from 'next/navigation';
const { Header: AntHeader, } = Layout;
import { MenuOutlined, UserOutlined } from "@ant-design/icons";
import { loggedOut } from '@/service/auth.service';
import { authKey } from '@/constants/storageKey';
import { useAppSelector } from '@/redux/hooks';
import { userLoggedOut } from '@/redux/slice/userSlice';
import useAuthCheck from '@/redux/hooks/useAuthCheck';
import styles from './header.module.css';

const roleLabels: Record<string, string> = {
    customer: 'Client',
    admin: 'Administrateur',
    super_admin: 'Super admin',
};

type HeaderProps = {
    onOpenSidebar: () => void;
};

const Header = ({ onOpenSidebar }: HeaderProps) => {
    useAuthCheck();
    const user = useAppSelector((state) => state.auth.user);
    const router = useRouter();

    const logout = () => {
        loggedOut(authKey);
        userLoggedOut(undefined);
        router.push('/');
    }
    const items: MenuProps["items"] = [
        {
            key: "0",
            label: (
                <Button onClick={logout} type="text" danger>
                    Déconnexion
                </Button>
            ),
        },
    ];
    return (
        <AntHeader className={styles.header}>
            <Button
                type="text"
                className={styles.menuButton}
                icon={<MenuOutlined />}
                aria-label="Ouvrir le menu de navigation"
                onClick={onOpenSidebar}
            />
            <div className={styles.account}>
                <span className={styles.role}>{roleLabels[user?.role ?? ""] || "Compte"}</span>
                <Dropdown menu={{ items }} trigger={["click"]}>
                    <button type="button" className={styles.accountButton} aria-label="Menu du compte">
                        <Avatar size="large" icon={<UserOutlined />} />
                    </button>
                </Dropdown>
            </div>
        </AntHeader>
    )
}

export default Header