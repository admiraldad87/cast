import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';

interface DataTableProps {
  columns: any[];
  data: any[];
  isLoading?: boolean;
  noResultsMessage?: string;
}

export function DataTable({ 
  columns, 
  data, 
  isLoading = false, 
  noResultsMessage = 'No results found.' 
}: DataTableProps) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column.accessorKey}>
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                {columns.map((column, j) => (
                  <TableCell key={`${i}-${j}`}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center">
                {noResultsMessage}
              </TableCell>
            </TableRow>
          ) : (
            data.map((row, i) => {
              if (!row) return null; // Skip undefined rows
              return (
                <TableRow key={i}>
                  {columns.map((column) => (
                    <TableCell key={column.accessorKey}>
                      {column.cell 
                        ? column.cell({ 
                            row: { 
                              ...row, 
                              original: row,
                              // Add any properties expected by react-table that might be missing
                              getValue: (key: string) => row[key] || '',
                              id: row.id || `row-${i}`
                            } 
                          }) 
                        : row[column.accessorKey] || ''}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}