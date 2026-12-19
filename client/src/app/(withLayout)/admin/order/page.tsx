'use client'

import Actionbar from "@/components/UI/ActionBar"
import FBreadCrumb from "@/components/UI/FBreadCrumb"
import FTable from "@/components/UI/FTable"
import dayjs from 'dayjs';
import { truncate } from "@/helpers/truncate"
import { useDeleteOrderMutation, useMarkInvoicePaidMutation, useOrdersQuery } from "@/redux/api/orderApi"
import { Button, message } from "antd"
import PopDelete from "@/components/UI/PopDelete"

const AllOrder = () => {
    const { data, isLoading } = useOrdersQuery({});
    const [deleteOrder] = useDeleteOrderMutation();
    const [markInvoicePaid, { isLoading: isMarking }] = useMarkInvoicePaidMutation();
    const onMarkPaid = async (id: string) => {
        try {
            await markInvoicePaid(id).unwrap();
            message.success('Facture marquée comme payée');
        } catch {
            message.error('Impossible de mettre à jour la facture');
        }
    };
    const columns = [
        {
            title: 'TotalAmount',
            dataIndex: 'totalAmount',
            sorter: true,
            key: 'title',
            render: function (data: any) {
                return data && truncate(data, 30)
            }
        },
        {
            title: 'Is Paid',
            dataIndex: 'isPaid',
            key: 'isPaid',
            render: function(data:any){
                return <>{data ? 'Payée' : 'Non payée'}</>
            }
        },
        {
            title: 'InvoiceNumber',
            dataIndex: 'invoiceNumber',
            key: 'invoiceNumber',
        },
        {
            title: 'createdAt',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: function (data: any) {
                return data && dayjs(data).format('MMM D, YYYY hh:mm A');
            }
        },
        {
            title: 'Action',
            key: "action",
            render: function (data: any) {
                return (
                    <div className="d-flex gap-2 align-items-center">
                        {!data.isPaid && (
                            <Button size="small" loading={isMarking} onClick={() => onMarkPaid(data.id)}>Marquer payée</Button>
                        )}
                        <PopDelete title="Service Request" fc={() => deleteOrder(data.id)} />
                    </div>
                )
            }
        },
    ];

    return (
        <>
            <FBreadCrumb items={[{ label: "dashboard", link: "/admin/dashboard", },]} />
            <Actionbar title="Order"></Actionbar>
            <div style={{ marginTop: '10px' }}>
                <FTable
                    loading={isLoading}
                    columns={columns}
                    dataSource={data}
                    showPagination={true}
                    showSizeChanger={true}
                />
            </div>
        </>
    )
}

export default AllOrder;