import React, { useState, useEffect } from 'react';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Database, Table, Edit, Trash2, Search, Plus, RefreshCw } from 'lucide-react';
import { useUser } from '@/hooks/use-user';

interface TableInfo {
  name: string;
  rowCount: number;
  columns: ColumnInfo[];
}

interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
  primary: boolean;
}

interface QueryResult {
  columns: string[];
  rows: any[];
  rowCount: number;
}

export function DatabaseAdminPage() {
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>('');
  const [tableData, setTableData] = useState<QueryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [customQuery, setCustomQuery] = useState('');
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [editingRow, setEditingRow] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(50);

  const { toast } = useToast();
  const { user } = useUser();

  // Load table list
  useEffect(() => {
    loadTables();
  }, []);

  // Load table data when table is selected
  useEffect(() => {
    if (selectedTable) {
      loadTableData(selectedTable, currentPage, pageSize);
    }
  }, [selectedTable, currentPage, pageSize]);

  const loadTables = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/database/tables');
      if (!res.ok) throw new Error('Failed to load tables');
      const data = await res.json();
      setTables(data.tables);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load database tables',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadTableData = async (tableName: string, page: number = 1, limit: number = 50) => {
    setLoading(true);
    try {
      const offset = (page - 1) * limit;
      const query = `SELECT * FROM ${tableName} ORDER BY id LIMIT ${limit} OFFSET ${offset}`;
      const res = await fetch('/api/admin/database/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });

      if (!res.ok) throw new Error('Failed to load table data');
      const data = await res.json();
      setTableData(data);
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to load data for table ${tableName}`,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const executeQuery = async () => {
    if (!customQuery.trim()) return;

    setLoading(true);
    try {
      const res = await fetch('/api/admin/database/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: customQuery })
      });

      if (!res.ok) throw new Error('Query failed');
      const data = await res.json();
      setQueryResult(data);

      toast({
        title: 'Query executed successfully',
        description: `Returned ${data.rowCount} rows`
      });
    } catch (error: any) {
      toast({
        title: 'Query failed',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const updateRow = async (tableName: string, id: any, updates: any) => {
    try {
      const res = await fetch('/api/admin/database/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table: tableName, id, updates })
      });

      if (!res.ok) throw new Error('Failed to update row');
      await res.json();

      toast({
        title: 'Success',
        description: 'Row updated successfully'
      });

      // Reload table data
      loadTableData(selectedTable, currentPage, pageSize);
    } catch (error: any) {
      toast({
        title: 'Update failed',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const deleteRow = async (tableName: string, id: any) => {
    if (!confirm('Are you sure you want to delete this row?')) return;

    try {
      const res = await fetch('/api/admin/database/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table: tableName, id })
      });

      if (!res.ok) throw new Error('Failed to delete row');
      await res.json();

      toast({
        title: 'Success',
        description: 'Row deleted successfully'
      });

      // Reload table data
      loadTableData(selectedTable, currentPage, pageSize);
    } catch (error: any) {
      toast({
        title: 'Delete failed',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const renderTable = (data: QueryResult, tableName: string) => {
    if (!data || !data.rows.length) {
      return <div className="text-center py-8 text-gray-500">No data found</div>;
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-gray-300">
          <thead>
            <tr className="bg-gray-50">
              {data.columns.map(col => (
                <th key={col} className="border border-gray-300 px-4 py-2 text-left font-semibold">
                  {col}
                </th>
              ))}
              <th className="border border-gray-300 px-4 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, index) => (
              <tr key={index} className="hover:bg-gray-50">
                {data.columns.map(col => (
                  <td key={col} className="border border-gray-300 px-4 py-2 max-w-xs truncate">
                    {editingRow && editingRow.id === row.id && editingRow.column === col ? (
                      <Input
                        value={editingRow.value}
                        onChange={(e) => setEditingRow({...editingRow, value: e.target.value})}
                        onBlur={() => {
                          updateRow(tableName, row.id, {[col]: editingRow.value});
                          setEditingRow(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            updateRow(tableName, row.id, {[col]: editingRow.value});
                            setEditingRow(null);
                          } else if (e.key === 'Escape') {
                            setEditingRow(null);
                          }
                        }}
                        autoFocus
                      />
                    ) : (
                      <span
                        className="cursor-pointer hover:bg-blue-100 px-1 rounded"
                        onClick={() => setEditingRow({id: row.id, column: col, value: row[col]})}
                      >
                        {String(row[col] || '').length > 50
                          ? String(row[col]).substring(0, 50) + '...'
                          : String(row[col] || '')
                        }
                      </span>
                    )}
                  </td>
                ))}
                <td className="border border-gray-300 px-4 py-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => deleteRow(tableName, row.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <HelmetProvider context={{}}>
        <Helmet>
          <title>Database Admin - Admin Dashboard</title>
        </Helmet>
      </HelmetProvider>

      <div className="flex items-center gap-4">
        <Database className="w-8 h-8 text-blue-600" />
        <div>
          <h1 className="text-2xl font-bold">Database Admin</h1>
          <p className="text-gray-600">Visual database management interface</p>
        </div>
      </div>

      <Tabs defaultValue="tables" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="tables">Tables</TabsTrigger>
          <TabsTrigger value="query">SQL Query</TabsTrigger>
          <TabsTrigger value="stats">Statistics</TabsTrigger>
        </TabsList>

        <TabsContent value="tables" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="md:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Table className="w-5 h-5" />
                  Tables ({tables.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {tables.map(table => (
                    <Button
                      key={table.name}
                      variant={selectedTable === table.name ? "default" : "outline"}
                      className="w-full justify-start"
                      onClick={() => {
                        setSelectedTable(table.name);
                        setCurrentPage(1);
                      }}
                    >
                      <div className="flex justify-between w-full">
                        <span className="truncate">{table.name}</span>
                        <Badge variant="secondary">{table.rowCount}</Badge>
                      </div>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="md:col-span-3">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>
                    {selectedTable ? `Table: ${selectedTable}` : 'Select a table'}
                  </CardTitle>
                  {selectedTable && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => loadTableData(selectedTable, currentPage, pageSize)}
                        disabled={loading}
                      >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {selectedTable ? (
                  <div className="space-y-4">
                    {tableData && (
                      <>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">
                            Showing {tableData.rows.length} of {tableData.rowCount} rows
                          </span>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                              disabled={currentPage === 1}
                            >
                              Previous
                            </Button>
                            <span className="px-3 py-1 bg-gray-100 rounded text-sm">
                              Page {currentPage}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCurrentPage(currentPage + 1)}
                              disabled={tableData.rows.length < pageSize}
                            >
                              Next
                            </Button>
                          </div>
                        </div>
                        {renderTable(tableData, selectedTable)}
                      </>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    Select a table from the sidebar to view its data
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="query" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>SQL Query Executor</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">SQL Query</label>
                <textarea
                  className="w-full h-32 p-3 border border-gray-300 rounded-md font-mono text-sm"
                  placeholder="SELECT * FROM users LIMIT 10;"
                  value={customQuery}
                  onChange={(e) => setCustomQuery(e.target.value)}
                />
              </div>
              <Button onClick={executeQuery} disabled={loading || !customQuery.trim()}>
                {loading ? 'Executing...' : 'Execute Query'}
              </Button>

              {queryResult && (
                <div className="space-y-2">
                  <h3 className="font-semibold">Results ({queryResult.rowCount} rows)</h3>
                  {renderTable(queryResult, 'query_result')}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stats" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Total Tables</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{tables.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Total Records</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {tables.reduce((sum, table) => sum + table.rowCount, 0).toLocaleString()}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Largest Table</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-semibold">
                  {tables.sort((a, b) => b.rowCount - a.rowCount)[0]?.name || 'N/A'}
                </div>
                <div className="text-sm text-gray-600">
                  {tables.sort((a, b) => b.rowCount - a.rowCount)[0]?.rowCount.toLocaleString() || 0} rows
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Database Size</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">~{Math.round(tables.reduce((sum, table) => sum + table.rowCount, 0) * 0.001)}MB</div>
                <div className="text-sm text-gray-600">Estimated</div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}