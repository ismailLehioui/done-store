'use client';

import { PhoneOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, Descriptions, Drawer, Input, message, Select, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useState } from 'react';
import { formatOrderNumber, SHOP_ORDER_STATUS, ShopOrderStatus } from '@/constants/shop';
import { ShopOrder, useGetShopOrdersQuery, useUpdateShopOrderStatusMutation } from '@/redux/api/shopOrdersApi';
import { formatPrice } from '@/utils/productPricing';

const statusOptions = (Object.keys(SHOP_ORDER_STATUS) as ShopOrderStatus[]).map((value) => ({
    value,
    label: SHOP_ORDER_STATUS[value].label,
}));

const StatusTag = ({ status }: { status: ShopOrderStatus }) => (
    <Tag color={SHOP_ORDER_STATUS[status].color}>{SHOP_ORDER_STATUS[status].label}</Tag>
);

const ShopOrdersPage = () => {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [status, setStatus] = useState<ShopOrderStatus | undefined>();
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<ShopOrder | null>(null);

    const { data, isFetching, refetch } = useGetShopOrdersQuery({
        page, limit: pageSize, ...(status && { status }), ...(search && { searchTerm: search }),
    });
    const [updateStatus, { isLoading: isUpdating }] = useUpdateShopOrderStatusMutation();

    const changeStatus = async (order: ShopOrder, next: ShopOrderStatus) => {
        if (next === 'cancelled' && !window.confirm(`Annuler la commande ${formatOrderNumber(order.orderNumber)} ? Le stock sera remis en vente.`)) return;
        try {
            const updated = await updateStatus({ id: order.id, status: next }).unwrap();
            if (selected?.id === order.id) setSelected(updated);
            message.success(`Commande ${formatOrderNumber(order.orderNumber)} : ${SHOP_ORDER_STATUS[next].label}`);
        } catch (err) {
            message.error((err as { data?: { message?: string } })?.data?.message || 'Mise à jour impossible');
        }
    };

    const columns: ColumnsType<ShopOrder> = [
        {
            title: 'Commande',
            key: 'number',
            render: (_, order) => (
                <Button type="link" style={{ padding: 0, fontWeight: 700 }} onClick={() => setSelected(order)}>
                    {formatOrderNumber(order.orderNumber)}
                </Button>
            ),
        },
        { title: 'Date', dataIndex: 'createdAt', render: (value: string) => dayjs(value).format('DD/MM/YYYY HH:mm') },
        { title: 'Client', key: 'client', render: (_, order) => `${order.firstName} ${order.lastName}` },
        {
            title: 'Téléphone',
            dataIndex: 'phone',
            render: (phone: string) => <a href={`tel:+216${phone}`}><PhoneOutlined /> {phone}</a>,
        },
        { title: 'Ville', key: 'city', render: (_, order) => `${order.city}, ${order.governorate}` },
        { title: 'Articles', key: 'items', render: (_, order) => order.items.reduce((sum, item) => sum + item.quantity, 0) },
        { title: 'Total', dataIndex: 'total', render: (total: string) => <strong>{formatPrice(total)}</strong> },
        {
            title: 'Statut',
            key: 'status',
            render: (_, order) => (
                <Select<ShopOrderStatus>
                    size="small"
                    value={order.status}
                    options={statusOptions}
                    disabled={order.status === 'cancelled' || isUpdating}
                    onChange={(next) => changeStatus(order, next)}
                    style={{ width: 130 }}
                />
            ),
        },
    ];

    return (
        <div>
            <Space style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', marginBottom: 16 }}>
                <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Commandes boutique</h1>
                <Space wrap>
                    <Input.Search
                        allowClear
                        placeholder="N°, téléphone, nom, ville"
                        onSearch={(value) => { setSearch(value.trim()); setPage(1); }}
                        style={{ width: 240 }}
                    />
                    <Select<ShopOrderStatus>
                        allowClear
                        placeholder="Tous les statuts"
                        options={statusOptions}
                        value={status}
                        onChange={(value) => { setStatus(value); setPage(1); }}
                        style={{ width: 160 }}
                    />
                    <Button icon={<ReloadOutlined />} onClick={() => refetch()} aria-label="Actualiser" />
                </Space>
            </Space>

            <Table<ShopOrder>
                rowKey="id"
                columns={columns}
                dataSource={data?.data ?? []}
                loading={isFetching}
                scroll={{ x: 900 }}
                pagination={{
                    current: page,
                    pageSize,
                    total: data?.meta?.total ?? 0,
                    showSizeChanger: true,
                    onChange: (nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); },
                }}
                locale={{ emptyText: 'Aucune commande pour le moment' }}
            />

            <Drawer
                open={!!selected}
                onClose={() => setSelected(null)}
                width={Math.min(520, typeof window === 'undefined' ? 520 : window.innerWidth)}
                title={selected ? <>Commande {formatOrderNumber(selected.orderNumber)} <StatusTag status={selected.status} /></> : null}
            >
                {selected && (
                    <>
                        <Descriptions column={1} size="small" bordered>
                            <Descriptions.Item label="Date">{dayjs(selected.createdAt).format('DD/MM/YYYY HH:mm')}</Descriptions.Item>
                            <Descriptions.Item label="Client">{selected.firstName} {selected.lastName}</Descriptions.Item>
                            <Descriptions.Item label="Téléphone"><a href={`tel:+216${selected.phone}`}>{selected.phone}</a></Descriptions.Item>
                            {selected.email && <Descriptions.Item label="E-mail">{selected.email}</Descriptions.Item>}
                            <Descriptions.Item label="Adresse">
                                {selected.address}, {selected.city}{selected.postalCode ? ` ${selected.postalCode}` : ''}, {selected.governorate}
                            </Descriptions.Item>
                            {selected.note && <Descriptions.Item label="Note">{selected.note}</Descriptions.Item>}
                            <Descriptions.Item label="Paiement">À la livraison (espèces)</Descriptions.Item>
                        </Descriptions>

                        <Table
                            style={{ marginTop: 16 }}
                            size="small"
                            rowKey="id"
                            pagination={false}
                            dataSource={selected.items}
                            columns={[
                                { title: 'Article', dataIndex: 'name' },
                                { title: 'Qté', dataIndex: 'quantity', width: 50 },
                                { title: 'Prix', dataIndex: 'unitPrice', render: (value: string) => formatPrice(value) },
                            ]}
                            summary={() => (
                                <>
                                    <Table.Summary.Row>
                                        <Table.Summary.Cell index={0} colSpan={2}>Livraison</Table.Summary.Cell>
                                        <Table.Summary.Cell index={1}>{formatPrice(selected.shippingFee)}</Table.Summary.Cell>
                                    </Table.Summary.Row>
                                    <Table.Summary.Row>
                                        <Table.Summary.Cell index={0} colSpan={2}><strong>Total à encaisser</strong></Table.Summary.Cell>
                                        <Table.Summary.Cell index={1}><strong>{formatPrice(selected.total)}</strong></Table.Summary.Cell>
                                    </Table.Summary.Row>
                                </>
                            )}
                        />

                        <Space style={{ marginTop: 16 }} wrap>
                            <span>Statut :</span>
                            <Select<ShopOrderStatus>
                                value={selected.status}
                                options={statusOptions}
                                disabled={selected.status === 'cancelled' || isUpdating}
                                onChange={(next) => changeStatus(selected, next)}
                                style={{ width: 160 }}
                            />
                        </Space>
                    </>
                )}
            </Drawer>
        </div>
    );
};

export default ShopOrdersPage;
