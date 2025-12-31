import React, { useState, useEffect } from 'react';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { ChevronLeft, ChevronRight, Edit, Trash2, Database, Search, Filter } from 'lucide-react';
import { useUser } from '@/hooks/use-user';

interface TableInfo {
  name: string;
  description: string;
  recordCount?: number;
}

interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
  defaultValue?: any;
}

interface TableData {
  columns: ColumnInfo[];
  rows: any[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
}

const TABLES: TableInfo[] = [
  { name: 'lures', description: 'Main lures catalog' },
  { name: 'lure_sources', description: 'Scraper sources configuration' },
  { name: 'lure_prices', description: 'Current lure prices' },
  { name: 'lure_price_history', description: 'Historical price data' },
  { name: 'lure_price_alerts', description: 'Price alert subscriptions' },
  { name: 'lure_reviews', description: 'User lure reviews' },
  { name: 'source_api_logs', description: 'API call logs' },
  { name: 'users', description: 'User accounts' },
  { name: 'weather_alerts', description: 'Weather alert data' },
  { name: 'bass_coins_transactions', description: 'Bass coins transactions' },
];

export function DatabaseManagerPage() {
  const [selectedTable, setSelectedTable] = useState<string>('');
  const [tableData, setTableData] = useState<TableData | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(50);
  const [editingRow, setEditingRow] = useState<any>(null);
  const { toast } = useToast();
  const { user } = useUser();

  // Load table data
  const loadTableData = async (tableName: string, page = 1, search = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        table: tableName,
        page: page.toString(),
        limit: pageSize.toString(),
        search: search
      });

      const res = await fetch(`/api/admin/database?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load table data');

      const data = await res.json();
      setTableData(data);
      setCurrentPage(page);
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to load ${tableName}: ${error.message}`,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle table selection
  const handleTableSelect = (tableName: string) => {
    setSelectedTable(tableName);
    setSearchTerm('');
    loadTableData(tableName, 1, '');
  };

  // Handle search
  const handleSearch = () => {
    if (selectedTable) {
      loadTableData(selectedTable, 1, searchTerm);
    }
  };

  // Handle page change
  const handlePageChange = (page: number) => {
    if (selectedTable) {
      loadTableData(selectedTable, page, searchTerm);
    }
  };

  // Handle row edit
  const handleEditRow = (row: any) => {
    setEditingRow({ ...row });
  };

  // Handle save edit
  const handleSaveEdit = async () => {
    if (!editingRow || !selectedTable) return;

    try {
      const res = await fetch(`/api/admin/database/${selectedTable}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingRow)
      });

      if (!res.ok) throw new Error('Failed to update row');

      toast({
        title: 'Success',
        description: 'Row updated successfully'
      });

      setEditingRow(null);
      loadTableData(selectedTable, currentPage, searchTerm);
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to update row: ${error.message}`,
        variant: 'destructive'
      });
    }
  };

  // Handle delete row
  const handleDeleteRow = async (row: any) => {
    if (!selectedTable || !confirm('Are you sure you want to delete this row?')) return;

    try {
      const primaryKey = tableData?.columns.find(col => col.name === 'id')?.name || 'id';
      const res = await fetch(`/api/admin/database/${selectedTable}/${row[primaryKey]}`, {
        method: 'DELETE'
      });

      if (!res.ok) throw new Error('Failed to delete row');

      toast({
        title: 'Success',
        description: 'Row deleted successfully'
      });

      loadTableData(selectedTable, currentPage, searchTerm);
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to delete row: ${error.message}`,
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="space-y-6">
      <HelmetProvider context={{}}>
        <Helmet>
          <title>Database Manager - Admin Dashboard</title>
        </Helmet>
      </HelmetProvider>

      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Database className="h-6 w-6" />
          Database Manager
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Table Selection Sidebar */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Tables</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {TABLES.map((table) => (
              <Button
                key={table.name}
                variant={selectedTable === table.name ? 'default' : 'outline'}
                className="w-full justify-start text-left"
                onClick={() => handleTableSelect(table.name)}
              >
                <div>
                  <div className="font-medium">{table.name}</div>
                  <div className="text-xs text-muted-foreground">{table.description}</div>
                </div>
              </Button>
            ))}
          </CardContent>
        </Card>

        {/* Main Content */}
        <div className="lg:col-span-3 space-y-4">
          {selectedTable && (
            <>
              {/* Search and Controls */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{selectedTable}</span>
                    {tableData && (
                      <Badge variant="secondary">
                        {tableData.totalCount} records
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Search..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                      className="flex-1"
                    />
                    <Button onClick={handleSearch} size="sm">
                      <Search className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Data Table */}
              {loading ? (
                <Card>
                  <CardContent className="py-8 text-center">
                    Loading...
                  </CardContent>
                </Card>
              ) : tableData ? (
                <Card>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            {tableData.columns.map((col) => (
                              <TableHead key={col.name} className="whitespace-nowrap">
                                {col.name}
                                {col.nullable && <span className="text-muted-foreground ml-1">*</span>}
                              </TableHead>
                            ))}
                            <TableHead className="w-24">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {tableData.rows.map((row, index) => (
                            <TableRow key={index}>
                              {tableData.columns.map((col) => (
                                <TableCell key={col.name} className="max-w-xs truncate">
                                  {editingRow && editingRow.id === row.id ? (
                                    <Input
                                      value={editingRow[col.name] || ''}
                                      onChange={(e) => setEditingRow({
                                        ...editingRow,
                                        [col.name]: e.target.value
                                      })}
                                      className="h-8"
                                    />
                                  ) : (
                                    <span title={String(row[col.name])}>
                                      {row[col.name]?.toString() || ''}
                                    </span>
                                  )}
                                </TableCell>
                              ))}
                              <TableCell>
                                <div className="flex gap-1">
                                  {editingRow && editingRow.id === row.id ? (
                                    <>
                                      <Button size="sm" onClick={handleSaveEdit}>
                                        Save
                                      </Button>
                                      <Button size="sm" variant="outline" onClick={() => setEditingRow(null)}>
                                        Cancel
                                      </Button>
                                    </>
                                  ) : (
                                    <>
                                      <Button size="sm" variant="outline" onClick={() => handleEditRow(row)}>
                                        <Edit className="h-3 w-3" />
                                      </Button>
                                      <Button size="sm" variant="outline" onClick={() => handleDeleteRow(row)}>
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    {/* Pagination */}
                    {tableData.totalCount > pageSize && (
                      <div className="flex items-center justify-between p-4 border-t">
                        <div className="text-sm text-muted-foreground">
                          Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, tableData.totalCount)} of {tableData.totalCount} records
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                          >
                            <ChevronLeft className="h-4 w-4" />
                            Previous
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={currentPage * pageSize >= tableData.totalCount}
                          >
                            Next
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">
                    Select a table to view data
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}