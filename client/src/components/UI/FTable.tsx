import { Table } from "antd";
import styles from "./FTable.module.css";

interface IProps {
    dataSource: any;
    columns: any[];
    loading?: boolean;
    pageSize?: number;
    totalPages?: number;
    showSizeChanger?: boolean;
    onPaginationChange?: (page: number, pageSize: number) => void;
    onTableChange?: (pagination: any, filter: any, sorter: any) => void;
    showPagination?: boolean;
}
const FTable = ({
    dataSource,
    columns,
    loading,
    pageSize,
    totalPages,
    showPagination = true,
    onPaginationChange,
    onTableChange,
    showSizeChanger
}: IProps) => {
    const paginationConfig = showPagination ? {
        pageSize: pageSize,
        total: totalPages,
        pageSizeOptions: [5, 10, 20],
        showSizeChanger: showSizeChanger,
        onChange: onPaginationChange,
        showPagination: true
    } : false;
    return (
        <div className={styles.tableViewport}>
            <Table
                className={styles.table}
                loading={loading}
                dataSource={dataSource}
                columns={columns}
                rowKey="id"
                onChange={onTableChange}
                pagination={paginationConfig}
                scroll={{ x: "max-content" }}
            />
        </div>
    )
}
export default FTable;