/*
 * Envío de bytes a un puerto serie (/dev/ttyS*) del terminal.
 * Guarda la configuración que tenía el puerto, pone la velocidad pedida,
 * escribe con límite de tiempo y deja el puerto como estaba, para no
 * molestar a otras aplicaciones (HioPos) que usen la misma impresora.
 */
#include <jni.h>
#include <termios.h>
#include <unistd.h>
#include <fcntl.h>
#include <errno.h>
#include <poll.h>
#include <string.h>
#include <stdio.h>
#include <time.h>
#include <sys/ioctl.h>

static speed_t to_speed(int baud) {
    switch (baud) {
        case 4800: return B4800;
        case 9600: return B9600;
        case 19200: return B19200;
        case 38400: return B38400;
        case 57600: return B57600;
        case 115200: return B115200;
        case 230400: return B230400;
        default: return 0;
    }
}

static long now_ms(void) {
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return ts.tv_sec * 1000L + ts.tv_nsec / 1000000L;
}

static jstring err(JNIEnv *env, const char *what, int code) {
    char buf[256];
    if (code) snprintf(buf, sizeof buf, "%s: %s", what, strerror(code));
    else snprintf(buf, sizeof buf, "%s", what);
    return (*env)->NewStringUTF(env, buf);
}

/* Devuelve null si todo fue bien, o un texto con el error. */
JNIEXPORT jstring JNICALL
Java_es_viceman_tpv_SerialPort_write(JNIEnv *env, jclass clazz, jstring jpath, jint baud,
                                     jboolean rtscts, jbyteArray jdata, jint timeoutMs) {
    (void) clazz;
    speed_t speed = to_speed(baud);
    if (!speed) return err(env, "Velocidad no admitida", 0);

    const char *path = (*env)->GetStringUTFChars(env, jpath, NULL);
    int fd = open(path, O_RDWR | O_NOCTTY | O_NONBLOCK);
    int openErr = errno;
    (*env)->ReleaseStringUTFChars(env, jpath, path);
    if (fd < 0) return err(env, "No se pudo abrir el puerto", openErr);

    struct termios old, cfg;
    if (tcgetattr(fd, &old) != 0) {
        int e = errno;
        close(fd);
        return err(env, "No es un puerto serie", e);
    }
    cfg = old;
    cfmakeraw(&cfg);
    cfsetispeed(&cfg, speed);
    cfsetospeed(&cfg, speed);
    cfg.c_cflag |= (CLOCAL | CREAD);
    cfg.c_cflag &= ~CSTOPB;
    if (rtscts) cfg.c_cflag |= CRTSCTS; else cfg.c_cflag &= ~CRTSCTS;
    if (tcsetattr(fd, TCSANOW, &cfg) != 0) {
        int e = errno;
        close(fd);
        return err(env, "No se pudo configurar el puerto", e);
    }

    jsize len = (*env)->GetArrayLength(env, jdata);
    jbyte *data = (*env)->GetByteArrayElements(env, jdata, NULL);
    jstring result = NULL;
    long deadline = now_ms() + (timeoutMs > 0 ? timeoutMs : 5000);
    jsize off = 0;

    while (off < len) {
        ssize_t n = write(fd, data + off, (size_t) (len - off));
        if (n > 0) { off += (jsize) n; continue; }
        if (n < 0 && errno != EAGAIN && errno != EINTR) {
            result = err(env, "Error al escribir", errno);
            break;
        }
        long left = deadline - now_ms();
        if (left <= 0) {
            result = err(env, "Tiempo agotado: la impresora no recibe (prueba otra velocidad o cambia RTS/CTS)", 0);
            break;
        }
        struct pollfd p = { fd, POLLOUT, 0 };
        poll(&p, 1, (int) (left > 500 ? 500 : left));
    }

    /* Espera a que salga todo por el cable antes de restaurar el puerto. */
    if (!result) {
        int pending = 0;
        while (ioctl(fd, TIOCOUTQ, &pending) == 0 && pending > 0 && now_ms() < deadline) usleep(10000);
        usleep(50000);
    }

    (*env)->ReleaseByteArrayElements(env, jdata, data, JNI_ABORT);
    tcsetattr(fd, TCSANOW, &old);
    close(fd);
    return result;
}
