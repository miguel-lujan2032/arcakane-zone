# Diagrama de clases

El diagrama muestra las clases, los atributos y las multiplicidades del diseño original de Arcakane Zone. [Abrir el archivo de Draw.io](<Diagrama de clases.drawio.png>).

```mermaid
classDiagram
    class AbstractUser

    namespace cuentas {
        class Rol {
            +TextField descripcion «opcional»
            +Boolean activo «por defecto true»
            +CharField nombre «máx. 50, único»
        }
        class Usuario {
            +EmailField email
            +Boolean is_active
            +Boolean is_staff
            +Boolean is_superuser
            +DateTime date_joined «auto»
            +DateTime last_login «opcional»
            +TextField direccion «opcional»
            +ImageField foto «opcional»
            +Boolean es_administrador «propiedad»
            +Boolean es_cliente «propiedad»
            +CharField username «máx. 150, único»
            +CharField password «máx. 128, hash»
            +CharField first_name «máx. 150»
            +CharField last_name «máx. 150»
            +CharField telefono «máx. 20, opcional»
        }
    }

    namespace catalogo {
        class Categoria {
            +TextField descripcion «opcional»
            +Boolean activo «por defecto true»
            +CharField nombre «máx. 100, único»
        }
        class Plataforma {
            +TextField descripcion «opcional»
            +Boolean activo «por defecto true»
            +CharField nombre «máx. 100, único»
        }
        class Genero {
            +TextField descripcion «opcional»
            +Boolean activo «por defecto true»
            +CharField nombre «máx. 100, único»
        }
        class Videojuego {
            +TextField descripcion «opcional»
            +PositiveInteger stock «por defecto 0»
            +ImageField portada «opcional»
            +Date fecha_lanzamiento «opcional»
            +Boolean activo «por defecto true»
            +DateTime creado_en «auto»
            +DateTime actualizado_en «auto»
            +Boolean disponible «propiedad»
            +CharField titulo «máx. 200»
            +Decimal precio «10 dígitos, 2 decimales»
        }
    }

    namespace pedidos {
        class Pedido {
            +DateTime creado_en «auto»
            +DateTime actualizado_en «auto»
            +Decimal total «propiedad calculada»
            +Boolean puede_cancelar «propiedad»
            +CharField estado «máx. 20, pendiente, pagado o cancelado»
        }
        class DetallePedido {
            +PositiveInteger cantidad «por defecto 1»
            +Decimal subtotal «propiedad calculada»
            +Decimal precio_unitario «10 dígitos, 2 decimales»
        }
    }

    namespace pagos {
        class Pago {
            +DateTime creado_en «auto»
            +Decimal monto «10 dígitos, 2 decimales»
            +CharField estado «máx. 20, aprobado, rechazado o pendiente»
            +CharField referencia «máx. 100, opcional»
        }
        class Venta {
            +DateTime registrada_en «auto»
            +Decimal total «10 dígitos, 2 decimales»
        }
    }

    namespace soporte {
        class Contacto {
            +EmailField email
            +TextField mensaje «opcional»
            +DateTime creado_en «auto»
            +Boolean atendido «por defecto false»
            +CharField nombre «máx. 150»
            +CharField telefono «máx. 20, opcional»
            +CharField asunto «máx. 200»
        }
    }

    AbstractUser <|-- Usuario
    Usuario "0..*" --> "0..1" Rol : rol «PROTECT»
    Videojuego "0..*" --> "1" Categoria : categoria «PROTECT»
    Videojuego "0..*" --> "1" Plataforma : plataforma «PROTECT»
    Videojuego "0..*" --> "1" Genero : genero «PROTECT»
    Pedido "0..*" --> "1" Usuario : cliente «PROTECT»
    Pedido "1" *-- "0..*" DetallePedido : detalles «CASCADE»
    DetallePedido "0..*" --> "1" Videojuego : videojuego «PROTECT»
    Pago "0..1" --> "1" Pedido : pedido «PROTECT»
    Venta "0..1" --> "1" Pedido : pedido «PROTECT»
    Contacto "0..*" --> "0..1" Usuario : usuario «SET_NULL»
```
