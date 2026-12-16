# Diagrama entidad-relación del diseño original

Esta versión conserva las entidades, claves y cardinalidades del diseño original de Arcakane Zone. [Abrir el archivo de Draw.io](<Diagrama entidad relación drawio.png>).

Consulta también el [diagrama del esquema normalizado](erd.md).

```mermaid
erDiagram
    ROL {
        bigint id PK
        varchar nombre UK "único, máx. 50"
        text descripcion "opcional"
        boolean activo
    }

    USUARIO {
        bigint id PK
        varchar username UK "máx. 150"
        varchar password "hash"
        varchar email "opcional"
        varchar first_name
        varchar last_name
        boolean is_active
        boolean is_staff
        boolean is_superuser
        datetime date_joined
        datetime last_login "opcional"
        varchar telefono "opcional"
        text direccion "opcional"
        varchar foto "ruta opcional"
        bigint rol_id FK "opcional"
    }

    CATEGORIA {
        bigint id PK
        varchar nombre UK "único, máx. 100"
        text descripcion "opcional"
        boolean activo
    }

    PLATAFORMA {
        bigint id PK
        varchar nombre UK "único, máx. 100"
        text descripcion "opcional"
        boolean activo
    }

    GENERO {
        bigint id PK
        varchar nombre UK "único, máx. 100"
        text descripcion "opcional"
        boolean activo
    }

    VIDEOJUEGO {
        bigint id PK
        varchar titulo "máx. 200"
        text descripcion "opcional"
        decimal precio "máx. 10 dígitos, 2 decimales"
        integer stock "positivo, por defecto 0"
        varchar portada "ruta opcional"
        date fecha_lanzamiento "opcional"
        boolean activo
        datetime creado_en
        datetime actualizado_en
        bigint categoria_id FK
        bigint plataforma_id FK
        bigint genero_id FK
    }

    PEDIDO {
        bigint id PK
        bigint cliente_id FK
        varchar estado "pendiente / pagado / cancelado"
        datetime creado_en
        datetime actualizado_en
    }

    DETALLE_PEDIDO {
        bigint id PK
        bigint pedido_id FK "único junto a videojuego_id"
        bigint videojuego_id FK "único junto a pedido_id"
        integer cantidad "positivo, por defecto 1"
        decimal precio_unitario "máx. 10 dígitos, 2 decimales"
    }

    PAGO {
        bigint id PK
        bigint pedido_id FK, UK "único, 1 a 1"
        decimal monto "máx. 10 dígitos, 2 decimales"
        varchar estado "aprobado / rechazado / pendiente"
        varchar referencia "opcional, máx. 100"
        datetime creado_en
    }

    VENTA {
        bigint id PK
        bigint pedido_id FK, UK "único, 1 a 1"
        decimal total "máx. 10 dígitos, 2 decimales"
        datetime registrada_en
    }

    CONTACTO {
        bigint id PK
        varchar nombre "máx. 150"
        varchar email
        varchar telefono "opcional"
        varchar asunto "máx. 200"
        text mensaje "opcional"
        bigint usuario_id FK "opcional"
        datetime creado_en
        boolean atendido
    }

    ROL |o..o{ USUARIO : "asigna"
    CATEGORIA ||..o{ VIDEOJUEGO : "clasifica"
    PLATAFORMA ||..o{ VIDEOJUEGO : "se juega en"
    GENERO ||..o{ VIDEOJUEGO : "agrupa"
    USUARIO ||..o{ PEDIDO : "realiza"
    PEDIDO ||..o{ DETALLE_PEDIDO : "contiene"
    VIDEOJUEGO ||..o{ DETALLE_PEDIDO : "incluido en"
    PEDIDO ||..o| PAGO : "se paga con"
    PEDIDO ||..o| VENTA : "genera"
    USUARIO |o..o{ CONTACTO : "envía"
```
