'use client'

import { Layout } from 'antd';
import Header from './Header';
import styles from './Content.module.css';
const { Content } = Layout;

type ContentsProps = {
    children: React.ReactNode;
    onOpenSidebar: () => void;
};

const Contents = ({ children, onOpenSidebar }: ContentsProps) => {
    return (
        <Content className={styles.content}>
            <Header onOpenSidebar={onOpenSidebar} />
            <div className={styles.pageContent}>
                {children}
            </div>
        </Content>
    )
}

export default Contents