"""Local descriptor-relative object access; private root and cooperative writers required."""
import os
import stat
from contextlib import contextmanager

DIR = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW | os.O_CLOEXEC
FILE = os.O_NOFOLLOW | os.O_CLOEXEC | os.O_NONBLOCK


def checked(fd, directory=False):
    info = os.fstat(fd)
    if info.st_uid != os.getuid() or not (stat.S_ISDIR(info.st_mode) if directory else stat.S_ISREG(info.st_mode)) or (not directory and info.st_nlink != 1):
        raise OSError('unsafe inode')
    return info


@contextmanager
def object_dir(root, account, create=False):
    fd = os.open(root, DIR)
    try:
        checked(fd, True)
        for name in ('objects', account):
            if create:
                try:
                    os.mkdir(name, 0o700, dir_fd=fd)
                    os.fsync(fd)
                except FileExistsError:
                    pass
            child = os.open(name, DIR, dir_fd=fd)
            os.close(fd)
            fd = child
            checked(fd, True)
        yield fd
    finally:
        os.close(fd)


def read_object(fd, name, size):
    obj = os.open(name, os.O_RDONLY | FILE, dir_fd=fd)
    with os.fdopen(obj, 'rb') as stream:
        info = checked(stream.fileno())
        if info.st_size != size:
            raise OSError('size mismatch')
        data = stream.read(size + 1)
        if len(data) != size:
            raise OSError('size mismatch')
        return data, info


def write_object(fd, name, data):
    obj = os.open(name, os.O_WRONLY | os.O_CREAT | os.O_EXCL | FILE, 0o600, dir_fd=fd)
    with os.fdopen(obj, 'wb') as stream:
        checked(stream.fileno())
        stream.write(data)
        stream.flush()
        os.fsync(stream.fileno())
    os.fsync(fd)


def unlink_checked(fd, name, info):
    current = os.stat(name, dir_fd=fd, follow_symlinks=False)
    if (current.st_dev, current.st_ino, current.st_nlink) != (info.st_dev, info.st_ino, 1):
        raise OSError('inode changed')
    os.unlink(name, dir_fd=fd)
    os.fsync(fd)


def absent(fd, name):
    try:
        os.stat(name, dir_fd=fd, follow_symlinks=False)
    except FileNotFoundError:
        return True
    return False
