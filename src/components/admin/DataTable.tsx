import { ReactNode } from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

interface Column<T> {
    header: string;
    accessor: keyof T | ((row: T) => ReactNode);
    className?: string;
}

interface DataTableProps<T> {
    columns: Column<T>[];
    data: T[];
    onRowClick?: (row: T) => void;
    emptyMessage?: string;
    loading?: boolean;
}

function DataTable<T extends { id: string }>({
    columns,
    data,
    onRowClick,
    emptyMessage = "No data found",
    loading = false,
}: DataTableProps<T>) {
    if (loading) {
        return (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="divide-y divide-border">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="h-16 px-4 flex items-center justify-between gap-4">
                            <div className="h-4 w-1/3 rounded admin-skeleton" />
                            <div className="h-4 w-1/4 rounded admin-skeleton" />
                            <div className="h-6 w-20 rounded-full admin-skeleton" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="max-h-[55vh] md:max-h-[68vh] overflow-auto">
                <Table className="admin-records">
                    <TableHeader className="sticky top-0 z-10 bg-muted">
                        <TableRow className="hover:bg-transparent border-b border-border">
                        {columns.map((col, i) => (
                            <TableHead
                                key={i}
                                className={`h-10 sm:h-11 font-display font-semibold text-muted-foreground uppercase tracking-[0.08em] text-[10px] ${col.className || ""}`}
                            >
                                {col.header}
                            </TableHead>
                        ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length}
                                    className="text-center py-10 text-muted-foreground"
                                >
                                    {emptyMessage}
                                </TableCell>
                            </TableRow>
                        ) : (
                            data.map((row) => (
                                <TableRow
                                    key={row.id}
                                    className={`${onRowClick ? "cursor-pointer" : ""} h-16 border-border hover:bg-muted transition-colors`}
                                    onClick={() => onRowClick?.(row)}
                                >
                                    {columns.map((col, i) => (
                                        <TableCell data-label={col.header} key={i} className={`${col.className || ""} px-3 py-2 sm:px-4 sm:py-3 text-sm align-middle text-foreground`}>
                                            {typeof col.accessor === "function"
                                                ? col.accessor(row)
                                                : (row[col.accessor] as ReactNode)}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

export default DataTable;
