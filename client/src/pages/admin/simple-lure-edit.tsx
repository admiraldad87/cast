import React, { useEffect, useState } from 'react';

export function SimpleLureEdit() {
  const [lures, setLures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingLure, setEditingLure] = useState(null);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch('/api/admin/lures', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setLures(data);
      setLoading(false);
    })
    .catch(err => {
      console.error('Error:', err);
      setLoading(false);
    });
  }, []);

  const handleEdit = (lure) => {
    setEditingLure(lure);
    setFormData({
      name: lure.name || '',
      description: lure.description || '',
      manufacturer: lure.manufacturer || '',
      price: lure.price ? String(lure.price) : '',
      size: lure.size || '',
      weight: lure.weight || '',
      color: lure.color || ''
    });
  };

  const handleSave = async () => {
    const token = localStorage.getItem('token');
    try {
      const response = await fetch(`/api/admin/lures/${editingLure.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          price: formData.price ? parseFloat(formData.price) : null
        })
      });

      if (response.ok) {
        alert('Lure updated successfully');
        setEditingLure(null);
        // Refresh list
        const updated = await fetch('/api/admin/lures', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await updated.json();
        setLures(data);
      } else {
        alert('Error updating lure');
      }
    } catch (error) {
      alert('Error updating lure');
    }
  };

  if (loading) return React.createElement('div', null, 'Loading...');

  if (editingLure) {
    return React.createElement('div', { style: { padding: '20px', maxWidth: '800px' } },
      React.createElement('h1', null, 'Edit Lure: ', editingLure.name),
      React.createElement('div', { style: { marginBottom: '10px' } },
        React.createElement('label', null, 'Name:'),
        React.createElement('input', {
          type: 'text',
          value: formData.name,
          onChange: (e) => setFormData({...formData, name: e.target.value}),
          style: { width: '100%', padding: '8px', marginTop: '5px' }
        })
      ),
      React.createElement('div', { style: { marginBottom: '10px' } },
        React.createElement('label', null, 'Description:'),
        React.createElement('textarea', {
          value: formData.description,
          onChange: (e) => setFormData({...formData, description: e.target.value}),
          style: { width: '100%', padding: '8px', marginTop: '5px', height: '100px' }
        })
      ),
      React.createElement('div', { style: { marginBottom: '10px' } },
        React.createElement('label', null, 'Manufacturer:'),
        React.createElement('input', {
          type: 'text',
          value: formData.manufacturer,
          onChange: (e) => setFormData({...formData, manufacturer: e.target.value}),
          style: { width: '100%', padding: '8px', marginTop: '5px' }
        })
      ),
      React.createElement('div', { style: { marginBottom: '10px' } },
        React.createElement('label', null, 'Price:'),
        React.createElement('input', {
          type: 'text',
          value: formData.price,
          onChange: (e) => setFormData({...formData, price: e.target.value}),
          style: { width: '100%', padding: '8px', marginTop: '5px' }
        })
      ),
      React.createElement('div', { style: { marginBottom: '10px' } },
        React.createElement('label', null, 'Size:'),
        React.createElement('input', {
          type: 'text',
          value: formData.size,
          onChange: (e) => setFormData({...formData, size: e.target.value}),
          style: { width: '100%', padding: '8px', marginTop: '5px' }
        })
      ),
      React.createElement('div', { style: { marginBottom: '10px' } },
        React.createElement('label', null, 'Weight:'),
        React.createElement('input', {
          type: 'text',
          value: formData.weight,
          onChange: (e) => setFormData({...formData, weight: e.target.value}),
          style: { width: '100%', padding: '8px', marginTop: '5px' }
        })
      ),
      React.createElement('div', { style: { marginBottom: '10px' } },
        React.createElement('label', null, 'Color:'),
        React.createElement('input', {
          type: 'text',
          value: formData.color,
          onChange: (e) => setFormData({...formData, color: e.target.value}),
          style: { width: '100%', padding: '8px', marginTop: '5px' }
        })
      ),
      React.createElement('div', { style: { marginTop: '20px' } },
        React.createElement('button', {
          onClick: handleSave,
          style: { padding: '10px 20px', marginRight: '10px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px' }
        }, 'Save'),
        React.createElement('button', {
          onClick: () => setEditingLure(null),
          style: { padding: '10px 20px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px' }
        }, 'Cancel')
      )
    );
  }

  return React.createElement('div', { style: { padding: '20px' } },
    React.createElement('h1', null, 'Admin Lure Management'),
    React.createElement('div', { style: { marginBottom: '20px' } },
      'Total lures: ', lures.length
    ),
    React.createElement('div', null,
      lures.map(lure => 
        React.createElement('div', { 
          key: lure.id, 
          style: { 
            border: '1px solid #ddd', 
            padding: '15px', 
            marginBottom: '10px', 
            borderRadius: '4px' 
          } 
        },
          React.createElement('h3', null, lure.name),
          React.createElement('p', null, 'Manufacturer: ', lure.manufacturer || 'N/A'),
          React.createElement('p', null, 'Price: $', lure.price || 'N/A'),
          React.createElement('p', null, 'Size: ', lure.size || 'N/A'),
          React.createElement('button', {
            onClick: () => handleEdit(lure),
            style: { 
              padding: '8px 16px', 
              backgroundColor: '#28a745', 
              color: 'white', 
              border: 'none', 
              borderRadius: '4px',
              cursor: 'pointer'
            }
          }, 'Edit')
        )
      )
    )
  );
}